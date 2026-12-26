#!/usr/bin/env python3
"""Records the iOS simulator and prints blank frames, CPU time and peak memory.

Usage: python3 measure-fling.py [label] [seconds]
Needs ffmpeg. Set DEVICE to a simulator id when more than one is running.
"""
import os
import re
import signal
import subprocess
import sys
import tempfile
import time

label = sys.argv[1] if len(sys.argv) > 1 else "run"
seconds = float(sys.argv[2]) if len(sys.argv) > 2 else 12
device = os.environ.get("DEVICE", "booted")
app = os.environ.get("APP", "com.legendapp.listtest")
W, H = 120, 260


def output(*command, **options):
    env = {**os.environ, "LC_ALL": "C"}
    return subprocess.run(command, capture_output=True, check=True, env=env, **options).stdout


jobs = output("xcrun", "simctl", "spawn", device, "launchctl", "list", text=True)
match = re.search(rf"^(\d+)\s+\S+\s+UIKitApplication:{re.escape(app)}\[", jobs, re.M)
if not match:
    sys.exit(f"Open {app} first")
pid = match[1]


def usage():
    cpu, rss = output("ps", "-o", "time=,rss=", "-p", pid, text=True).split()
    total = 0.0
    for part in cpu.split(":"):
        total = total * 60 + float(part)
    return total, int(rss) / 1024


video = os.path.join(tempfile.mkdtemp(), f"{label}.mp4")
recorder = subprocess.Popen(
    ["xcrun", "simctl", "io", device, "recordVideo", "--codec", "h264", "--force", video],
    stderr=subprocess.PIPE,
    stdout=subprocess.DEVNULL,
    text=True,
)
for line in recorder.stderr:
    if "Recording started" in line:
        break
else:
    sys.exit("The recording did not start. Stop any other recording or restart the simulator.")
print(f"Flick now: {seconds:.0f} s", flush=True)
before, peak = usage()
end = time.time() + seconds
while time.time() < end:
    after, memory = usage()
    peak = max(peak, memory)
    time.sleep(0.25)
recorder.send_signal(signal.SIGINT)
recorder.wait(timeout=30)

raw = output(
    "ffmpeg", "-v", "error", "-i", video, "-vf", f"fps=60,scale={W}:{H},format=gray", "-f", "rawvideo", "-"
)
# Skips the header with the frame rates and the composer.
top, bottom = int(H * 0.2), int(H * 0.85)
gaps = []
for frame in range(0, len(raw) - W * H + 1, W * H):
    best = run = 0
    for y in range(top, bottom):
        row = raw[frame + y * W : frame + (y + 1) * W]
        run = run + 1 if max(row) - min(row) < 10 else 0
        best = max(best, run)
    gaps.append(best / (bottom - top))
blank = sum(gap > 0.4 for gap in gaps)
print(
    f"{label}: blank >40% in {blank} of {len(gaps)} frames, largest gap {max(gaps):.0%}"
    f" | CPU {after - before:.1f} s | peak memory {peak:.0f} MB\n{video}"
)
