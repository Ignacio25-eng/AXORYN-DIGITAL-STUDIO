import unittest
from indexnow import select, sitemap

class SelectionTests(unittest.TestCase):
    def test_only_changed(self):
        a,b = "https://axoryn.es/", "https://axoryn.es/casos/a.html"
        self.assertEqual(select({a,b},{a,b},{"index.html"}), [a])
        self.assertEqual(select({a,b},{a,b},{"README.md"}), [])
        self.assertEqual(select({a,b},{a,b},{"css/site.css"}), sorted([a,b]))
        self.assertEqual(select({a},{a,b},{"casos/a.html"}), [b])
        self.assertEqual(select({a,b},{a},{"casos/a.html"}), [b])
    def test_reject_foreign_domain(self):
        with self.assertRaises(ValueError):
            sitemap('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://other.example/</loc></url></urlset>')

if __name__ == "__main__":
    unittest.main()
