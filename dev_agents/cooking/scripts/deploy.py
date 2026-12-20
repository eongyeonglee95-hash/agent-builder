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


PHOTO_RULES = ("lib/dish-photo.mjs", "lib/photo-candidates.mjs", "lib/soup-photo.mjs")


def photo_release(sha, main):
    """Allow only an isolated child of the deployed version, merged into the pinned main."""
    commit(main)
    parents = git("show", "-s", "--format=%P", sha).decode().split()
    require(len(parents) == 1, "사진 배포본은 현재 운영 커밋에서 직접 만드세요.")
    base = parents[0]
    require(git("merge-base", sha, main).decode().strip() == sha, "사진 배포본을 main에 병합하세요.")
    changed = set(git("diff", "--no-renames", "--relative", "--name-only", "-z",
                      base, sha, "--", ".").decode().split("\0")) - {""}
    require(changed and changed.issubset(PHOTO_RULES), "사진 생성 기준 외의 변경이 있습니다.")
    require(not git("diff", "--name-only", sha, main, "--", *PHOTO_RULES),
            "사진 생성 기준이 main과 다릅니다.")
    verify(base)
    return main


FAMILY_FILES = ("mobile/family.js", "mobile/porcelain.css", "mobile/assets/family/setting.svg",
                *(f"mobile/assets/family/{name}.webp" for name in ("clean", "youth", "later", "more")))
FAMILY_SHARED = ("mobile/app.js", "mobile/identity.css")


def change_blocks(base, target, path):
    """Keep the original position and exact edits, ignoring offsets from other changes on main."""
    diff = git("diff", "--no-color", "--no-renames", "-U0", base, target, "--", path)
    blocks = re.split(rb"^@@ -(\d+(?:,\d+)?) \+\d+(?:,\d+)? @@[^\n]*\n", diff, flags=re.M)
    return set(zip(blocks[1::2], blocks[2::2]))


def family_release(sha, main):
    commit(main)
    parents = git("show", "-s", "--format=%P", sha).decode().split()
    require(len(parents) == 1, "가족 화면 배포본은 현재 운영 커밋에서 직접 만드세요.")
    base = parents[0]
    require(git("merge-base", sha, main).decode().strip() == sha, "가족 화면 배포본을 main에 병합하세요.")
    changed = set(git("diff", "--no-renames", "--name-only", "-z", base, sha).decode().split("\0")) - {""}
    files = (*FAMILY_FILES, *FAMILY_SHARED, "mobile/sw.js")
    require(changed == {"dev_agents/cooking/" + name for name in files}, "가족 화면 배포 파일 목록이 다릅니다.")
    require(not git("diff", "--name-only", sha, main, "--", *FAMILY_FILES), "가족 화면 파일이 main과 다릅니다.")
    for path in FAMILY_SHARED:
        edits = change_blocks(base, sha, path)
        require(edits and edits <= change_blocks(base, main, path), f"{path}에 main과 다른 수정이 있습니다.")

    # Keep all existing production cache entries, including photos absent from main.
    def worker(ref):
        return git("show", f"{ref}:dev_agents/cooking/mobile/sw.js").splitlines(keepends=True)

    source = worker(main)
    version, = [line for line in source if line.startswith(b"const CACHE = ")]
    assets, = [line for line in source if line.startswith(b"FILES.push('./assets/family/")]
    prior = worker(base)
    expected = [version if line.startswith(b"const CACHE = ") else line for line in prior]
    expected.insert(source.index(assets), assets)
    require(worker(sha) == expected, "가족 캐시 외의 변경이 있습니다.")
    verify(base)
    return main


PREVIEW_FILES = ("lib/photo-admin.html", "lib/photo-admin.css", "lib/photo-admin.js", "lib/photo-review.mjs",
                 "mobile/food-photos.js", "mobile/thumbnail-view.js", "mobile/app.js", "mobile/public-recipes.js",
                 "mobile/sw.js")


def preview_release(sha, main):
    """Publish the tested preview without shipping unrelated family or recommendation changes."""
    commit(main)
    parents = git("show", "-s", "--format=%P", sha).decode().split()
    require(len(parents) == 1, "검수 화면은 현재 운영 커밋에서 직접 만드세요.")
    base = parents[0]
    require(git("merge-base", sha, main).decode().strip() == sha, "검수 화면을 main에 병합하세요.")
    paths = set(git("diff", "--no-renames", "--name-only", "-z", base, sha).decode().split("\0")) - {""}
    require(paths == {"dev_agents/cooking/" + p for p in PREVIEW_FILES}, "사진 검수 화면의 배포 파일이 다릅니다.")
    for path in PREVIEW_FILES:
        edits = change_blocks(base, sha, path)
        applied = change_blocks(base, main, path)
        if path == "mobile/food-photos.js":
            # main exports an extra homeCandidate helper; the release retains the live catalogue.
            applied = {(line, block.replace(b"thumbnail, homeCandidate, homeSource, homeFiles, largeSource,",
                                            b"thumbnail, homeSource, homeFiles, largeSource,"))
                       for line, block in applied}
        require(edits and edits <= applied, f"{path}에 main과 다른 수정이 있습니다.")
    verify(base)
    return main


def launch_release(sha, main):
    """Only ship the installed app's icons, startup images, manifest and cache change."""
    commit(main)
    parents = git("show", "-s", "--format=%P", sha).decode().split()
    require(len(parents) == 1, "아이콘 배포본은 현재 운영 커밋에서 직접 만드세요.")
    base = parents[0]
    require(git("merge-base", sha, main).decode().strip() == sha, "아이콘 배포본을 main에 병합하세요.")
    html = git("show", sha + ":dev_agents/cooking/mobile/index.html").decode()
    startup = re.findall(r'<link rel="apple-touch-startup-image" href="(assets/launch/jar-\d+x\d+\.png)"', html)
    require(startup and len(startup) == len(set(startup)), "아이폰 시작 이미지 목록을 확인하세요.")
    assets = ("mobile/manifest.webmanifest", "mobile/assets/icon.svg", "mobile/assets/icon-black-180.png",
              "mobile/assets/icon-192.png", "mobile/assets/icon-512.png", *("mobile/" + name for name in startup))
    shared = ("mobile/index.html", "mobile/sw.js")
    paths = set(git("diff", "--no-renames", "--name-only", "-z", base, sha).decode().split("\0")) - {""}
    require(paths == {"dev_agents/cooking/" + f for f in (*assets, *shared)}, "아이콘 배포 파일이 다릅니다.")
    require(not git("diff", "--name-only", sha, main, "--", *assets), "아이콘 또는 시작 이미지가 main과 다릅니다.")
    for file in shared:
        edits = change_blocks(base, sha, file)
        require(edits and edits <= change_blocks(base, main, file), f"{file}에 main과 다른 수정이 있습니다.")
    verify(base)
    return main


def run(action, branch, sha, reviewed=None, photo_main=None, family_main=None, preview_main=None, launch_main=None):
    require(branch == "main", "Fly에는 운영 main만 배포합니다.")
    commit(sha)
    if action == "verify":
        require(not reviewed and not photo_main and not family_main and not preview_main and not launch_main, "verify에는 확인할 커밋만 지정하세요.")
        return verify(sha)
    require(action in ("plan", "deploy"), "알 수 없는 작업입니다.")
    require(reviewed, "로컬에서 검수한 커밋이 필요합니다.")
    require(not git("diff", "--name-only", commit(reviewed), sha, "--", *FILES),
            "운영 후보의 실행 파일이 로컬 검수본과 다릅니다.")
    require(sum(map(bool, (photo_main, family_main, preview_main, launch_main))) <= 1, "한 번에 한 가지 범위만 지정하세요.")
    expected_main = sha
    if photo_main:
        expected_main = photo_release(sha, photo_main)
    if family_main:
        expected_main = family_release(sha, family_main)
    if preview_main:
        expected_main = preview_release(sha, preview_main)
    if launch_main:
        expected_main = launch_release(sha, launch_main)
    with tempfile.TemporaryDirectory(prefix="hankki-") as tmp:
        prepare(Path(tmp), sha)
        # Inspect the candidate, not a potentially different working copy. Keep review files out of Fly.
        home_photo_audit.report(home_photo_audit.audit(Path(tmp)))
        print(action, branch, sha, APP, VOLUME, flush=True)
        if action == "plan":
            return
        fly = shutil.which("flyctl") or shutil.which("fly")
        require(fly, "Fly CLI를 먼저 준비하세요.")
        require(remote_commit(branch) == expected_main, "원격 브랜치와 대상이 다릅니다. 변경 내용을 다시 확인하세요.")
        subprocess.run([fly, "deploy", "--app", APP, "--config", "fly.toml",
                        "--ha=false", "--remote-only"], cwd=tmp, check=True)
        verify(sha)
        if remote_commit(branch) != expected_main:
            print("배포 중 원격 브랜치가 변경됐습니다. 실제 반영된 버전은", sha, file=sys.stderr)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["plan", "deploy", "verify"])
    parser.add_argument("branch", choices=["main"])
    parser.add_argument("sha")
    parser.add_argument("reviewed", nargs="?")
    group = parser.add_mutually_exclusive_group()
    group.add_argument("--launch-main", help="홈 아이콘과 시작 이미지를 병합한 main 전체 SHA")
    group.add_argument("--preview-main", help="운영 사진 검수·큰 사진 변경을 병합한 main 전체 SHA")
    group.add_argument("--family-main", help="우리 가족 화면만 배포할 때 해당 커밋을 병합한 main 전체 SHA")
    group.add_argument("--photo-main", help="사진 생성 기준만 배포할 때 해당 커밋을 병합한 main 전체 SHA")
    try:
        run(**vars(parser.parse_args()))
    except (ValueError, OSError, subprocess.CalledProcessError) as error:
        sys.exit(f"배포 점검 중단 — {error}")
