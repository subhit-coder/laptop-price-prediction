"""Run with FastAPI listening on localhost:8000 after installing the model deps."""
import json
import unittest
from urllib.error import HTTPError
from urllib.request import Request, urlopen

BASE = "http://127.0.0.1:8000/api/"
SPEC = {
    "brand": "Lenovo", "type": "Notebook", "cpu": "Intel Core i5", "gpu": "Intel",
    "os": "Windows", "ram": 8, "ssd": 256, "hdd": 0, "weight": 1.8,
    "screen": 15.6, "resolution": "1920x1080", "touchscreen": False, "ips": True,
}


def req(path, data=None):
    headers = {"Content-Type": "application/json"}
    with urlopen(Request(BASE + path, None if data is None else json.dumps(data).encode(),
                         headers=headers), timeout=10) as res:
        return json.load(res)


class LaptopIQSmokeTest(unittest.TestCase):
    def test_success(self):
        self.assertEqual(req("health")["status"], "ok")
        options = req("options")
        self.assertIn(SPEC["brand"], options["brand"])
        self.assertIn(SPEC["ssd"], options["ssd"])
        estimate = req("predict", SPEC)
        self.assertGreater(estimate["price"], 0)
        self.assertEqual(len(estimate["comparables"]), 3)
        self.assertTrue(all(c["price"] > 0 for c in estimate["comparables"]))
        self.assertEqual(estimate, req("predict", SPEC))

    def test_reject_invalid_specs(self):
        for edits in ({"screen": 0}, {"ssd": 0}, {"brand": "unknown"}, {"ram": 3},
                      {"resolution": "invalid"}, {"mystery": True}):
            with self.subTest(edits=edits):
                with self.assertRaises(HTTPError) as caught:
                    req("predict", {**SPEC, **edits})
                self.assertEqual(caught.exception.code, 422)


if __name__ == "__main__":
    unittest.main()
