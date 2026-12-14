"""Inspect FIT message structure offline. No field contents are printed or exported."""
import argparse
from collections import Counter, defaultdict
import json
from pathlib import Path


def crc16(data):
    crc = 0
    for byte in data:
        crc ^= byte
        for _ in range(8):
            crc = (crc >> 1) ^ (0xA001 if crc & 1 else 0)
    return crc


def layout(data):
    if len(data) < 14 or data[8:12] != b".FIT" or data[0] < 12:
        raise ValueError("Not a FIT file")
    pos = data[0]
    end = pos + int.from_bytes(data[4:8], "little")
    if end + 2 != len(data):
        raise ValueError("Expected one complete FIT file")
    if crc16(data) != 0:
        raise ValueError("File CRC mismatch")
    definitions = {}
    fields = defaultdict(set)
    counts = Counter()

    def take(size):
        nonlocal pos
        if pos + size > end:
            raise ValueError("Truncated FIT record")
        pos += size
        return data[pos-size:pos]

    while pos < end:
        header = take(1)[0]
        compressed = bool(header & 0x80)
        local = (header >> 5) & 3 if compressed else header & 15
        if not compressed and header & 0x40:
            _, arch = take(2)
            if arch not in (0, 1):
                raise ValueError("Unknown architecture")
            message = int.from_bytes(take(2), "big" if arch else "little")
            length = 0
            for _ in range(take(1)[0]):
                num, size, _base_type = take(3)
                length += size
                fields[message].add(num)
            if header & 0x20:
                for _ in range(take(1)[0]):
                    _, size, _developer = take(3)
                    length += size
            definitions[local] = (message, length)
        else:
            if local not in definitions:
                raise ValueError("Missing local FIT definition")
            message, size = definitions[local]
            # Skip the entire payload, including personal values.
            pos += size
            if pos > end:
                raise ValueError("Record exceeds declared data length")
            counts[message] += 1
    return {key: {"count": counts[key], "fields": sorted(fields[key])}
            for key in sorted(fields)}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("file", type=Path)
    args = parser.parse_args()
    try:
        result = layout(args.file.read_bytes())
    except (ValueError, OSError) as error:
        parser.error(str(error))
    print(json.dumps(result, indent=None))
