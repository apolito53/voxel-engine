# Lantern Reach sound effects

[author.py](author.py) synthesizes the effects from a fixed random seed. The
[mono MP3](lantern.mp3) and its [cue sheet](cues.json) are a pair. Commit
both outputs after editing the generator. There are no third-party recordings.

To rebuild, run `python assets/sfx/author.py` from the repository
root with NumPy, SciPy and FFmpeg with libmp3lame installed. These tools are
only needed for authoring. The game build uses the checked-in files.

Each cue has a list of [start, duration] pairs in seconds. Adjacent clips have
silent guards. Wind and foliage loop inside their cyclic guards. One-shots
include their own transient, texture and decay. The runtime adds listener
position, filtering, room response and a few late stone bounces.

After changing levels, audition several footsteps in succession, then a hard
landing, a rapid carve and a full block break. Also check the transition from
a sealed stone room to a one-block window. See the
[browser checks](../../docs/testing.md#sound-effects).
