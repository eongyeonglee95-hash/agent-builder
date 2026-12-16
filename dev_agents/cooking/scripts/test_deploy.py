"""Git에서 실제 실행 파일을 추출한다. 네트워크와 Fly 호출은 대역으로 시험한다."""
import json
import subprocess
import unittest
from pathlib import Path
from unittest.mock import patch

import deploy


class DeployTest(unittest.TestCase):
    def setUp(self):
        quiet = patch("builtins.print")
        quiet.start()
        self.addCleanup(quiet.stop)
        self.sha = deploy.git("rev-parse", "HEAD").decode().strip()
        self.calls = []
        self.real_run = subprocess.run
        self.branch = "dev-qa"

    def cli(self, argv, **kwargs):
        if argv[0] == "git" and argv[1] == "ls-remote":
            ref = "refs/heads/" + self.branch
            self.assertEqual(argv[-1], ref)
            return subprocess.CompletedProcess(argv, 0, f"{self.sha}\t{ref}\n".encode())
        if argv[0] == "fake-fly":
            app, volume = deploy.TARGETS[self.branch]
            self.assertEqual(argv[1:], ["deploy", "--app", app, "--config", "fly.toml",
                                        "--ha=false", "--remote-only"])
            folder = Path(kwargs["cwd"])
            text = (folder / "fly.toml").read_text()
            self.assertIn(f'app = "{app}"', text)
            self.assertIn(f'source = "{volume}"', text)
            self.assertEqual((folder / "mobile" / deploy.MARKER).read_text(), f"{self.branch} {self.sha}\n")
            self.assertEqual({p.name for p in folder.iterdir()},
                             {"mobile", "Dockerfile", "fly.toml", "package.json", "scripts", "lib", "server.mjs"})
            self.calls.append(self.branch)
            return subprocess.CompletedProcess(argv, 0)
        self.assertIn(argv[0], ["git", "tar"])
        if argv[0] == "git":
            self.assertIn(argv[1], ["archive", "show", "ls-tree", "rev-parse", "diff"])
        return self.real_run(argv, **kwargs)

    def live(self, branch, path):
        if path == deploy.MARKER:
            return f"{branch} {self.sha}\n".encode()
        if path == "healthz":
            return b'{"ok":true}'
        if path == "api/config":
            return json.dumps(dict(login=True, signedIn=False)).encode()
        return deploy.git("show", f"{self.sha}:dev_agents/cooking/mobile/{path}")

    def test_separate_targets(self):
        with patch("deploy.shutil.which", return_value="fake-fly"), patch("deploy.read_live", self.live), \
                patch("subprocess.run", self.cli):
            deploy.run("plan", "dev-qa", self.sha)
            self.assertFalse(self.calls)
            deploy.run("deploy", "dev-qa", self.sha)
            self.branch = "main"
            deploy.run("deploy", "main", self.sha, self.sha)
        self.assertEqual(self.calls, ["dev-qa", "main"])

    def test_production_without_qa(self):
        with self.assertRaisesRegex(ValueError, "개발 커밋"):
            deploy.run("plan", "main", self.sha)

    def test_changed_payload(self):
        original = deploy.git
        with patch("deploy.git", side_effect=lambda *args: b"mobile/app.js" if args[0] == "diff" else original(*args)):
            with self.assertRaisesRegex(ValueError, "실행 파일"):
                deploy.run("plan", "main", self.sha, self.sha)

    def test_qa_version_mismatch(self):
        with patch("deploy.shutil.which", return_value="fake-fly"), patch("deploy.read_live", return_value=b"dev-qa old\n"), \
                patch("subprocess.run", self.cli), self.assertRaisesRegex(ValueError, "배포 버전"):
            deploy.run("deploy", "main", self.sha, self.sha)
        self.assertFalse(self.calls)

    def test_moved_branch(self):
        def moved(argv, **kwargs):
            if argv[:2] == ["git", "ls-remote"]:
                return subprocess.CompletedProcess(argv, 0, b"other refs/heads/dev-qa")
            return self.cli(argv, **kwargs)
        with patch("deploy.shutil.which", return_value="fake-fly"), patch("subprocess.run", moved), \
                self.assertRaisesRegex(ValueError, "원격 브랜치"):
            deploy.run("deploy", "dev-qa", self.sha)
        self.assertFalse(self.calls)

    def test_failed_deploy_is_not_success(self):
        def fail(argv, **kwargs):
            if argv[0] == "fake-fly":
                raise subprocess.CalledProcessError(1, argv)
            return self.cli(argv, **kwargs)
        with patch("deploy.shutil.which", return_value="fake-fly"), patch("subprocess.run", fail), \
                patch("deploy.read_live") as read, self.assertRaises(subprocess.CalledProcessError):
            deploy.run("deploy", "dev-qa", self.sha)
        read.assert_not_called()


if __name__ == "__main__":
    unittest.main()
