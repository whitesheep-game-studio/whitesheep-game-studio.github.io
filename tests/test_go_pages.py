"""The house-banner landing pages must exist and stay localized in eight languages."""
import json
import re
import subprocess
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LANGUAGES = ['ko', 'en', 'ja', 'es', 'hi', 'zh-Hans', 'zh-Hant', 'pt-BR']


class GoPagesTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        subprocess.run([sys.executable, 'build.py'], cwd=ROOT, check=True, capture_output=True)
        cls.data = json.loads((ROOT / 'content/go/pages.json').read_text(encoding='utf-8'))

    def test_every_page_has_all_languages(self):
        self.assertEqual(sorted(self.data['languages']), sorted(LANGUAGES))
        for name in self.data['pages']:
            for code in LANGUAGES:
                text = (ROOT / 'docs/go' / name / code / 'index.html').read_text(encoding='utf-8')
                self.assertIn(f'<html lang="{code}">', text)
                self.assertEqual(text.count('<h1>'), 1)
                if code != 'ko':
                    body = re.sub(r'<nav class="go-languages".*?</nav>', '', text.split('<body>')[1], flags=re.S)
                    self.assertIsNone(re.search('[가-힣]', body), f'{name}/{code}')

    def test_daily_series_links_thirteen_apps(self):
        text = (ROOT / 'docs/go/daily/ja/index.html').read_text(encoding='utf-8')
        self.assertEqual(text.count('https://apps.apple.com/app/id'), 13)

    def test_fox_series_lists_released_games_on_both_pages(self):
        for path in ('docs/go/fox/pt-BR/index.html', 'docs/fox/index.html'):
            text = (ROOT / path).read_text(encoding='utf-8')
            self.assertEqual(text.count('https://apps.apple.com/app/id'), 4, path)


if __name__ == '__main__':
    unittest.main()
