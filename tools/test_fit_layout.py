"""Regression tests for the FIT layout inspector using synthetic messages only."""
import unittest

from fit_layout import crc16, layout


def activity(records):
    header = bytes([12, 16, 0, 0]) + len(records).to_bytes(4, "little") + b".FIT"
    body = header + records
    return body + crc16(body).to_bytes(2, "little")


# Define a record message with one four-byte field.
DEFINITION = bytes([0x40, 0, 0, 20, 0, 1, 3, 4, 0x86])


class LayoutTests(unittest.TestCase):
    def test_summary_omits_field_values(self):
        for payload in (b"abcd", b"wxyz"):
            data = activity(DEFINITION + b"\0" + payload + b"\0" + payload)
            self.assertEqual(layout(data), {20: {"count": 2, "fields": [3]}})

    def test_bad_crc(self):
        data = bytearray(activity(DEFINITION))
        data[-1] ^= 1
        with self.assertRaisesRegex(ValueError, "CRC"):
            layout(data)

    def test_truncated_record(self):
        with self.assertRaisesRegex(ValueError, "exceeds"):
            layout(activity(DEFINITION + b"\0abc"))

    def test_undefined_message(self):
        with self.assertRaisesRegex(ValueError, "Missing local"):
            layout(activity(b"\0"))


if __name__ == "__main__":
    unittest.main()
