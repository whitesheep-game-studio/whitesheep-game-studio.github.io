"""Verify that every generated page can load its integrity-protected assets."""
import base64
import hashlib
from html.parser import HTMLParser
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
from urllib.parse import urlsplit


ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("website_build", ROOT / "build.py")
build = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(build)


class Assets(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.refs = []
        self.feed(html)

    def handle_starttag(self, tag, attributes):
        attributes = dict(attributes)
        if tag == "script" and attributes.get("src"):
            self.refs.append((attributes["src"], attributes.get("integrity")))
        elif tag == "link" and attributes.get("rel") == "stylesheet":
            self.refs.append((attributes["href"], attributes.get("integrity")))


class BuildIntegrityTests(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.output = Path(temporary.name) / "docs"
        patcher = patch.object(build, "OUT", self.output)
        patcher.start()
        self.addCleanup(patcher.stop)
        build.main()

    def test_each_released_android_app_gets_a_google_play_badge_next_to_app_store(self):
        for slug, package in (("kanjigyeol", "kanji"), ("jgrammar", "jgrammar")):
            play = f"https://play.google.com/store/apps/details?id=com.whitesheep0601.{package}"
            for page in (f"apps/{slug}", "apps", ""):
                html = (self.output / page / "index.html").read_text(encoding="utf-8")
                self.assertEqual(html.count(play), 1, page)
                self.assertIn('data-store="Android"', html)
                self.assertLess(html.index("apps.apple.com"), html.index(play), page)
            detail = (self.output / f"apps/{slug}/index.html").read_text(encoding="utf-8")
            self.assertEqual(detail.count('class="store-tiles"'), 1)
            self.assertEqual(detail.count('class="store-tile"'), 2)
        for slug in ("itcert",):
            html = (self.output / "apps" / slug / "index.html").read_text(encoding="utf-8")
            self.assertEqual(html.count("play.google.com"), 0, slug)
            self.assertEqual(html.count('class="store-tile"'), 1, slug)

    def test_all_pages_match_actual_served_asset_bytes(self):
        pages = list(self.output.rglob("*.html"))
        self.assertGreater(len(pages), 0)
        for page in pages:
            references = Assets(page.read_text(encoding="utf-8")).refs
            # Banner targets (/go/, /japanese/<language>/) are static per language: stylesheet only, no script.
            parts = page.relative_to(self.output).parts
            static = parts[0] == 'go' or (parts[0] == 'japanese' and len(parts) == 3)
            expected = 1 if static else 3
            self.assertEqual(len(references), expected, page)
            self.assertEqual(
                {urlsplit(url).path for url, _ in references},
                {"/style.css"} if static else {"/style.css", "/directory.js", "/i18n.js"},
            )
            for url, integrity in references:
                with self.subTest(page=page.relative_to(self.output), url=url):
                    parsed = urlsplit(url)
                    digest = hashlib.sha384(
                        (self.output / parsed.path.lstrip("/")).read_bytes()
                    ).digest()
                    self.assertEqual(
                        integrity, "sha384-" + base64.b64encode(digest).decode("ascii")
                    )
                    self.assertEqual(parsed.query, "v=" + digest.hex()[:16])

    def test_app_help_routes_disclose_relevant_data_and_listed_apps_get_an_introduction(self):
        apps = json.loads((ROOT / "content/app-help.json").read_text(encoding="utf-8"))
        self.assertEqual(len(apps), 7)
        catalog = (self.output / "apps/index.html").read_text(encoding="utf-8")
        registry = json.loads((ROOT / "apps.json").read_text(encoding="utf-8"))
        listed_slugs = {app["slug"] for app in registry}
        self.assertEqual(
            {app["slug"] for app in apps} & listed_slugs,
            {"bible", "khistory", "hanmun", "timegrain", "daily-chinese-history", "daily-japanese-history"},
        )
        for app in apps:
            slug = app["slug"]
            listed = slug in listed_slugs
            with self.subTest(slug=slug):
                self.assertEqual(f'data-slug="{slug}"' in catalog, listed)
                pages = self.output / "apps" / slug
                support = (pages / "support/index.html").read_text(encoding="utf-8")
                self.assertIn(f'href="/apps/{slug}/sources/"', support)
                sources = (pages / "sources/index.html").read_text(encoding="utf-8")
                self.assertIn(app["name"], sources)
                self.assertEqual(sources.count("<h1>"), 1)
                root = (pages / "index.html").read_text(encoding="utf-8")
                self.assertIn(f'<link rel="canonical" href="{build.ORIGIN}/apps/{slug}/">', root)
                root_article = root[root.index('<article'):root.index('</article>')]
                support_article = support[support.index('<article'):support.index('</article>')]
                # A listed app introduces itself at the root; others show support there.
                self.assertEqual(root_article == support_article, not listed)
                privacy = (pages / "privacy/index.html").read_text(encoding="utf-8")
                self.assertIn(app["name"], support)
                self.assertIn(app["scope"], support)
                self.assertIn(f'href="/apps/{slug}/privacy/"', support)
                self.assertIn(f'href="/apps/{slug}/support/"', privacy)
                self.assertIn(f'href="mailto:{build.EMAIL}"', privacy)
                self.assertEqual(privacy.count("<h1>"), 1)
                self.assertEqual("스토어 결제 상태를 확인" in privacy, app.get("tips", False))
                self.assertEqual("묵상·기도 메모" in privacy, app["profile"] == "reading")
                self.assertEqual("가계부와 근태 기록" in privacy, app["profile"] == "planner")
                live = bool(app.get("app_store_url"))
                stage = '<span class="status live">iOS 출시</span>' if listed else '<p class="eyebrow">iOS 출시</p>'
                self.assertEqual(stage in support, live)
                self.assertEqual(stage in privacy, live)
                self.assertEqual("출시 예정" in support, not live)
                self.assertEqual(f'class="store-tile" data-store="iOS" href="{app.get("app_store_url")}"' in support, live)

    def test_all_released_apps_render_valid_app_store_badges(self):
        apps = json.loads((ROOT / "apps.json").read_text(encoding="utf-8"))
        released = [app for app in apps if app["status"] == "출시"]
        self.assertEqual(len(released), 72)
        catalog = (self.output / "apps/index.html").read_text(encoding="utf-8")
        for app in released:
            slug = app["slug"]
            url = app["app_store_url"]
            with self.subTest(slug=slug):
                self.assertEqual(build.public_store_url(url, "ios"), url)
                self.assertIn(url, catalog)
                detail = (self.output / "apps" / slug / "index.html").read_text(encoding="utf-8")
                self.assertIn(url, detail)
                self.assertGreaterEqual(detail.count('class="store-tile"'), 1)

    def test_customs_sources_are_published_and_linked_from_support(self):
        support = (self.output / 'apps/pocket-customs/support/index.html').read_text(encoding='utf-8')
        self.assertIn('href="/apps/pocket-customs/sources/"', support)
        sources = (self.output / 'apps/pocket-customs/sources/index.html').read_text(encoding='utf-8')
        self.assertIn('비공식 학습 앱', sources)
        self.assertIn('대표하거나 이들과 제휴하지 않습니다', sources)
        self.assertIn('https://www.q-net.or.kr/site/customs', sources)
        self.assertIn('https://www.law.go.kr/법령/관세법', sources)
        self.assertIn('artlSeq=5256324', sources)
        self.assertIn('artlSeq=5275925', sources)
        self.assertNotIn('최신 공고', sources)

    def test_asset_change_updates_integrity_and_cache_key(self):
        before = Assets((self.output / "index.html").read_text(encoding="utf-8")).refs
        script = self.output / "i18n.js"
        script.write_bytes(script.read_bytes() + b"\n// Asset update\n")
        build.write_page("after-update", "Asset update", "<h1>Asset update</h1>")
        after = Assets(
            (self.output / "after-update/index.html").read_text(encoding="utf-8")
        ).refs
        for old, new in zip(before, after):
            if urlsplit(old[0]).path == "/i18n.js":
                self.assertNotEqual(old[0], new[0])
                self.assertNotEqual(old[1], new[1])
            else:
                self.assertEqual(old, new)


class DraftSkeletonTests(unittest.TestCase):
    PARTS = ("index", "support", "privacy", "sources", "terms")

    def test_draft_apps_have_every_page_and_stay_out_of_apps_json(self):
        drafts = json.loads((ROOT / "drafts.json").read_text(encoding="utf-8"))
        registered = {app["slug"] for app in json.loads((ROOT / "apps.json").read_text(encoding="utf-8"))}
        slugs = [draft["slug"] for draft in drafts]
        self.assertEqual(len(slugs), len(set(slugs)))
        for draft in drafts:
            with self.subTest(slug=draft["slug"]):
                self.assertNotIn(draft["slug"], registered)
                for part in self.PARTS:
                    page = ROOT / "content" / draft["slug"] / f"{part}.html"
                    self.assertTrue(page.is_file(), page)
                    self.assertIn("data-skeleton", page.read_text(encoding="utf-8"))

    def test_draft_pages_are_built_with_noindex_but_not_linked_or_listed(self):
        drafts = json.loads((ROOT / "drafts.json").read_text(encoding="utf-8"))
        with tempfile.TemporaryDirectory() as temporary:
            output = Path(temporary) / "docs"
            with patch.object(build, "OUT", output):
                build.main()
            listed = "".join(
                (output / page).read_text(encoding="utf-8") for page in ("index.html", "apps/index.html", "sitemap.xml")
            )
            for draft in drafts:
                with self.subTest(slug=draft["slug"]):
                    self.assertNotIn(f"/apps/{draft['slug']}/", listed)
                    for part in ("", "support/", "privacy/", "sources/", "terms/"):
                        html = (output / "apps" / draft["slug"] / part / "index.html").read_text(encoding="utf-8")
                        self.assertIn('<meta name="robots" content="noindex, follow">', html)
                        self.assertNotIn("apps.apple.com", html)

    def test_build_refuses_to_publish_a_registered_skeleton(self):
        draft = json.loads((ROOT / "drafts.json").read_text(encoding="utf-8"))[0]
        apps = json.loads((ROOT / "apps.json").read_text(encoding="utf-8"))
        apps.append({**apps[-1], "slug": draft["slug"], "name": draft["name"]})
        with tempfile.TemporaryDirectory() as temporary:
            fakes = {build.ROOT / "apps.json": apps, build.ROOT / "drafts.json": []}
            real_read = Path.read_text

            def fake_read(path, *args, **kwargs):
                if path in fakes:
                    return json.dumps(fakes[path], ensure_ascii=False)
                return real_read(path, *args, **kwargs)

            with patch.object(build, "OUT", Path(temporary) / "docs"), patch.object(Path, "read_text", fake_read):
                with self.assertRaisesRegex(ValueError, "Unfinished skeleton page"):
                    build.main()

    def test_build_rejects_a_slug_in_both_registries(self):
        draft = json.loads((ROOT / "drafts.json").read_text(encoding="utf-8"))[0]
        apps = json.loads((ROOT / "apps.json").read_text(encoding="utf-8"))
        apps.append({**apps[-1], "slug": draft["slug"], "name": draft["name"]})
        with tempfile.TemporaryDirectory() as temporary:
            original = build.ROOT / "apps.json"
            real_read = Path.read_text

            def fake_read(path, *args, **kwargs):
                if path == original:
                    return json.dumps(apps, ensure_ascii=False)
                return real_read(path, *args, **kwargs)

            with patch.object(build, "OUT", Path(temporary) / "docs"), patch.object(Path, "read_text", fake_read):
                with self.assertRaises(ValueError):
                    build.main()

if __name__ == "__main__":
    unittest.main()
