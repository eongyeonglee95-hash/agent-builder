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
        self.branch = "main"

    def cli(self, argv, **kwargs):
        if argv[0] == "git" and argv[1] == "ls-remote":
            ref = "refs/heads/" + self.branch
            self.assertEqual(argv[-1], ref)
            return subprocess.CompletedProcess(argv, 0, f"{self.sha}\t{ref}\n".encode())
        if argv[0] == "fake-fly":
            app, volume = deploy.APP, deploy.VOLUME
            self.assertEqual(argv[1:], ["deploy", "--app", app, "--config", "fly.toml",
                                        "--ha=false", "--remote-only"])
            folder = Path(kwargs["cwd"])
            text = (folder / "fly.toml").read_text()
            self.assertIn(f'app = "{app}"', text)
            self.assertIn(f'source = "{volume}"', text)
            self.assertEqual((folder / "mobile" / deploy.MARKER).read_text(), f"{self.branch} {self.sha}\n")
            self.assertEqual({p.name for p in folder.iterdir()},
                             {"mobile", "Dockerfile", "fly.toml", "package.json", "scripts", "lib", "server.mjs", "docs"})
            self.assertEqual([p.name for p in (folder / "docs").rglob("*") if p.is_file()], ["chicken-reference.jpg"])
            self.calls.append(self.branch)
            return subprocess.CompletedProcess(argv, 0)
        self.assertIn(argv[0], ["git", "tar", "node"])
        if argv[0] == "node":
            self.assertEqual(Path(argv[1]).name, "home-photo-sources.cjs")
            self.assertTrue((Path(kwargs["cwd"]) / "mobile" / deploy.MARKER).is_file())
        if argv[0] == "git":
            self.assertIn(argv[1], ["archive", "show", "ls-tree", "rev-parse", "diff"])
        return self.real_run(argv, **kwargs)

    def live(self, path):
        if path == deploy.MARKER:
            return f"main {self.sha}\n".encode()
        if path == "healthz":
            return b'{"ok":true}'
        if path == "api/config":
            return json.dumps(dict(login=True, signedIn=False)).encode()
        return deploy.git("show", f"{self.sha}:dev_agents/cooking/mobile/{path}")

    def test_only_production(self):
        with patch("deploy.shutil.which", return_value="fake-fly"), patch("deploy.read_live", self.live), \
                patch("subprocess.run", self.cli):
            deploy.run("plan", "main", self.sha, self.sha)
            self.assertFalse(self.calls)
            deploy.run("deploy", "main", self.sha, self.sha)
        self.assertEqual(self.calls, ["main"])

    def test_no_remote_development(self):
        for action in ("deploy", "plan", "verify"):
            with self.assertRaisesRegex(ValueError, "운영 main만"):
                deploy.run(action, "dev-qa", self.sha)

    def test_production_without_local_review(self):
        with self.assertRaisesRegex(ValueError, "로컬에서 검수한"):
            deploy.run("plan", "main", self.sha)

    def test_changed_payload(self):
        original = deploy.git
        with patch("deploy.git", side_effect=lambda *args: b"mobile/app.js" if args[0] == "diff" else original(*args)):
            with self.assertRaisesRegex(ValueError, "실행 파일"):
                deploy.run("plan", "main", self.sha, self.sha)

    def test_production_version_mismatch(self):
        with patch("deploy.read_live", return_value=b"main old\n"), self.assertRaisesRegex(ValueError, "실제 배포 버전"):
            deploy.run("verify", "main", self.sha)

    def test_launch_release(self):
        base, release, main = ("a" * 40, "b" * 40, "c" * 40)
        files = ["assets/icon.svg", "assets/icon-black-180.png", "assets/icon-192.png", "assets/icon-512.png",
                 "manifest.webmanifest", "index.html", "sw.js", "assets/launch/jar-1170x2532.png"]
        def fake(*args):
            if args[0] == "rev-parse":
                return main.encode()
            if args[:2] == ("show", "-s"):
                return base.encode()
            if args[0] == "merge-base":
                return release.encode()
            if args[0] == "show":
                return b'<link rel="apple-touch-startup-image" href="assets/launch/jar-1170x2532.png">'
            if "-z" in args:
                return b"".join(f"dev_agents/cooking/mobile/{p}\0".encode() for p in files)
            if "-U0" in args:
                return b"@@ -3 +3 @@\n-old\n+black\n"
            return mismatch
        mismatch = b""
        with patch("deploy.git", side_effect=fake), patch("deploy.verify") as verify:
            self.assertEqual(deploy.launch_release(release, main), main)
            mismatch = b"mobile/assets/icon.svg"
            with self.assertRaises(ValueError):
                deploy.launch_release(release, main)
            mismatch = b""
            files.append("app.js")
            with self.assertRaises(ValueError):
                deploy.launch_release(release, main)
            verify.assert_called_once_with(base)

    def test_preview_release(self):
        base, release, main = ("e" * 40, "f" * 40, "a" * 40)
        names = b"".join(f"dev_agents/cooking/{p}\0".encode() for p in deploy.PREVIEW_FILES)

        def fake(*args):
            if args[0] == "rev-parse":
                return main.encode()
            if args[:2] == ("show", "-s"):
                return base.encode()
            if args[0] == "merge-base":
                return release.encode()
            if "-z" in args:
                return changed
            return b"@@ -11 +11 @@\n-old\n+new\n" if release in args else applied

        changed, applied = names, b"@@ -11 +18 @@\n-old\n+new\n"
        with patch("deploy.git", side_effect=fake), patch("deploy.verify") as verify:
            self.assertEqual(deploy.preview_release(release, main), main)
            for changed, applied in [(names + b"server.mjs\0", applied), (names, b"@@ -11 +18 @@\n-old\n+other\n")]:
                with self.assertRaises(ValueError):
                    deploy.preview_release(release, main)
            verify.assert_called_once_with(base)

    def test_family_release(self):
        base, candidate, main = ("a" * 40, "b" * 40, "c" * 40)
        files = (*deploy.FAMILY_FILES, *deploy.FAMILY_SHARED, "mobile/sw.js")
        names = b"".join(f"dev_agents/cooking/{name}\0".encode() for name in files)
        edit = b"@@ -1 +1 @@\n-old\n+family\n"
        cache = b"const CACHE = 'new';\nFILES.push('./assets/family/setting.svg');\n"
        photo = b"FILES.push('./photo.jpg');\n"

        def fake(*args):
            if args[0] == "rev-parse":
                return main.encode()
            if args[:2] == ("show", "-s"):
                return base.encode()
            if args[0] == "merge-base":
                return candidate.encode()
            if args[0] == "show":
                ref = args[1].split(":")[0]
                return {base: b"const CACHE = 'old';\n" + photo, candidate: worker, main: cache}[ref]
            if "-z" in args:
                return changed
            if "-U0" in args:
                return edit if main in args else edits
            return b""

        changed, edits, worker = names, edit, cache + photo
        with patch("deploy.git", side_effect=fake), patch("deploy.verify") as verify:
            self.assertEqual(deploy.family_release(candidate, main), main)
            verify.assert_called_once_with(base)
            for changed, edits, worker in [(names + b"server.mjs\0", edit, cache + photo),
                                            (names, edit.replace(b"-1 ", b"-5 "), cache + photo),
                                            (names, edit, cache)]:
                with self.assertRaises(ValueError):
                    deploy.family_release(candidate, main)
            verify.assert_called_once_with(base)

    def test_moved_branch(self):
        def moved(argv, **kwargs):
            if argv[:2] == ["git", "ls-remote"]:
                return subprocess.CompletedProcess(argv, 0, b"other refs/heads/main")
            return self.cli(argv, **kwargs)
        with patch("deploy.shutil.which", return_value="fake-fly"), patch("subprocess.run", moved), \
                self.assertRaisesRegex(ValueError, "원격 브랜치"):
            deploy.run("deploy", "main", self.sha, self.sha)
        self.assertFalse(self.calls)

    def test_failed_deploy_is_not_success(self):
        def fail(argv, **kwargs):
            if argv[0] == "fake-fly":
                raise subprocess.CalledProcessError(1, argv)
            return self.cli(argv, **kwargs)
        with patch("deploy.shutil.which", return_value="fake-fly"), patch("subprocess.run", fail), \
                patch("deploy.read_live") as read, self.assertRaises(subprocess.CalledProcessError):
            deploy.run("deploy", "main", self.sha, self.sha)
        read.assert_not_called()


if __name__ == "__main__":
    unittest.main()
