import hashlib
import tempfile
import unittest
from pathlib import Path

from home_photo_audit import classify, needs_review


class PhotoAuditTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.mobile = Path(tmp.name).resolve()
        self.row = {"id": "recipe", "src": "assets/home/test.webp"}
        self.file = self.mobile / self.row["src"]
        self.file.parent.mkdir(parents=True)
        self.file.write_bytes(b"v1")
        self.vote = {"레시피 ID": "recipe", "원본 경로": "original.png",
                     "원본 SHA-256": hashlib.sha256(b"v1").hexdigest(), "AI 판정": "PASS",
                     "사용자 판정": ""}

    def verdict(self):
        return classify(self.row, self.mobile, [self.vote])[1]

    def test_feedback_wins_and_follows_the_file(self):
        self.assertEqual(self.verdict(), "AI PASS")
        self.vote["사용자 판정"] = "FAIL"
        self.assertEqual(self.verdict(), "사용자 FAIL")
        self.row["id"] = "other"
        self.assertEqual(self.verdict(), "사용자 FAIL")
        self.file.write_bytes(b"v2")
        self.assertEqual(self.verdict(), "미검수")

    def test_pass_requires_same_recipe_and_bytes(self):
        self.vote["사용자 판정"] = "PASS"
        self.assertEqual(self.verdict(), "사용자 PASS")
        self.file.write_bytes(b"webp")
        self.assertEqual(self.verdict(), "미검수")
        self.vote["적용본 SHA-256"] = hashlib.sha256(b"webp").hexdigest()
        self.assertEqual(self.verdict(), "사용자 PASS")
        self.row["id"] = "other"
        self.assertEqual(self.verdict(), "미검수")

    def test_fallback_and_unavailable_photos_cannot_pass(self):
        self.row["src"] = self.vote["원본 경로"] = "https://example.com/dish.jpg"
        self.assertEqual(self.verdict(), "미검수")
        self.vote["사용자 판정"] = "FAIL"
        self.assertEqual(self.verdict(), "사용자 FAIL")
        self.row["src"] = "assets/home/missing.webp"
        self.assertEqual(self.verdict(), "미검수")
        self.assertTrue(needs_review({"source":"목록용", "verdict":"AI PASS"}))


if __name__ == "__main__":
    unittest.main()
