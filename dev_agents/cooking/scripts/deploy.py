"""우리집 한끼 수동 배포. Git 브랜치 변경과 Fly 리소스 생성은 하지 않는다."""
import argparse
import json
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
from urllib.request import Request, urlopen

import home_photo_audit

ROOT = Path(__file__).resolve().parent.parent
APP, VOLUME = "our-table", "hankki_data"
FILES = ("Dockerfile", "fly.toml", "package.json", "server.mjs", "lib", "mobile", "scripts/dish-photo.mjs", "docs/home-photos/chicken-reference.jpg")
MARKER = "hankki-release.txt"


def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT)


def require(ok, reason):
    if not ok:
        raise ValueError(reason)


def commit(value):
    require(re.fullmatch("[a-f0-9]{40}", value), "전체 커밋 SHA를 지정하세요.")
    require(git("rev-parse", "--verify", value + "^{commit}").decode().strip() == value, "커밋을 확인하세요.")
    return value


def prepare(folder, sha):
    # 추적되지 않는 .env, SQLite, 목업과 다른 세션의 파일은 빌드에 넣지 않는다.
    paths = git("ls-tree", "-r", "-z", sha, "--", *FILES).split(b"\0")
    require(all(item.startswith((b"100644 blob ", b"100755 blob ")) for item in paths if item),
            "실행 파일 목록에 링크나 하위 저장소가 있습니다.")
    archive = git("archive", "--format=tar", sha, "--", *FILES)
    subprocess.run(["tar", "-xf", "-"], cwd=folder, input=archive, check=True)
    lines = (folder / "fly.toml").read_text().splitlines()
    for key, value in (("app", APP), ("source", VOLUME)):
        require([row.strip() for row in lines if re.match(rf"^\s*{key}\s*=", row)] == [f'{key} = "{value}"'],
                "Fly 운영 앱이나 볼륨 설정이 달라졌습니다.")
    with (folder / "mobile" / MARKER).open("x") as marker:
        marker.write(f"main {sha}\n")


def read_live(path):
    url = f"https://{APP}.fly.dev/{path}"
    with urlopen(Request(url, headers={"Cache-Control": "no-cache"}), timeout=30) as response:
        require(response.url == url, "다른 주소로 연결됐습니다.")
        return response.read()


def verify(sha):
    require(read_live(MARKER) == f"main {sha}\n".encode(), "실제 배포 버전이 다릅니다.")
    require(json.loads(read_live("healthz")).get("ok") is True, "서버 상태를 확인하세요.")
    config = json.loads(read_live("api/config"))
    require(config.get("login") is True and config.get("signedIn") is False, "로그인 설정을 확인하세요.")
    for file in ("index.html", "sw.js", "app.js"):
        expected = git("show", f"{sha}:dev_agents/cooking/mobile/{file}")
        require(read_live(file) == expected, f"실제 {file}이 커밋과 다릅니다.")
    print(f"검증 통과 https://{APP}.fly.dev/ {sha}")


def remote_commit(branch):
    ref = "refs/heads/" + branch
    remote = git("ls-remote", "--exit-code", "origin", ref).decode().split()
    require(len(remote) == 2 and remote[1] == ref, "원격 브랜치를 확인할 수 없습니다.")
    return remote[0]


def run(action, branch, sha, reviewed=None):
    require(branch == "main", "Fly에는 운영 main만 배포합니다.")
    commit(sha)
    if action == "verify":
        require(not reviewed, "verify에는 확인할 커밋만 지정하세요.")
        return verify(sha)
    require(action in ("plan", "deploy"), "알 수 없는 작업입니다.")
    require(reviewed, "로컬에서 검수한 커밋이 필요합니다.")
    require(not git("diff", "--name-only", commit(reviewed), sha, "--", *FILES),
            "운영 후보의 실행 파일이 로컬 검수본과 다릅니다.")
    with tempfile.TemporaryDirectory(prefix="hankki-") as tmp:
        prepare(Path(tmp), sha)
        # Inspect the candidate, not a potentially different working copy. Keep review files out of Fly.
        home_photo_audit.report(home_photo_audit.audit(Path(tmp)))
        print(action, branch, sha, APP, VOLUME, flush=True)
        if action == "plan":
            return
        fly = shutil.which("flyctl") or shutil.which("fly")
        require(fly, "Fly CLI를 먼저 준비하세요.")
        require(remote_commit(branch) == sha, "원격 브랜치와 대상이 다릅니다. 변경 내용을 다시 확인하세요.")
        subprocess.run([fly, "deploy", "--app", APP, "--config", "fly.toml",
                        "--ha=false", "--remote-only"], cwd=tmp, check=True)
        verify(sha)
        if remote_commit(branch) != sha:
            print("배포 중 원격 브랜치가 변경됐습니다. 실제 반영된 버전은", sha, file=sys.stderr)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["plan", "deploy", "verify"])
    parser.add_argument("branch", choices=["main"])
    parser.add_argument("sha")
    parser.add_argument("reviewed", nargs="?")
    try:
        run(**vars(parser.parse_args()))
    except (ValueError, OSError, subprocess.CalledProcessError) as error:
        sys.exit(f"배포 점검 중단 — {error}")
