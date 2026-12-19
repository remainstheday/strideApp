# STRIDE

**Replace the iFit software on a NordicTrack treadmill. Keep the belt, lose the subscription.**

**Please note**: This is a hobby project by one person and Claude Code, please don't get upset at that. Claude Code is enabling me to be able to do something I've dreamed of doing for a few years but didn't have the ability. Now I'm able to run/run on my own physical hardware that I bought without it having someone else's subscription software on it. If you don't like that 90% of this was coded with AI tools like Claude Code - then this isn't the project for you. If you want to fork this, put your fingerprints all over it ... please do, I'd welcome that!

> ### 🚧 Early days and factory reset has saved me more than once
>
> It works, and I run on it most days, but it works on *my* machine. Nobody
> else has installed it yet and I've no idea how it behaves on other hardware.
>
> Nothing here is supported, so use it at your own risk. If it goes wrong a
> factory reset puts the original software back, and I've done that plenty of
> times while building this.
>
> Read the code, take the [protocol notes](protocol/FITPRO_PROTOCOL.md), and
> tell me what board your treadmill has.

> ⚠️ **This drives a motorised treadmill.** Read [SAFETY.md](SAFETY.md) before
> you install anything. Your physical safety key is still the stop that matters
> and it cuts the motor directly. STRIDE drives the incline, but speed is only
> ever suggested. You decide when to go faster.

> **Gen 7.** The jailbreak works, and STRIDE drives the Gen 7's motor board,
> which speaks a different protocol, [FitPro 2](protocol/FITPRO2_PROTOCOL.md).
> It runs on a Gen 7 NordicTrack X22i with iFit builds from August 2026. It was
> tested with the belt empty first, and has since been run on. The steps are
> in [INSTALL.md](docs/INSTALL.md), marked Gen 7. One machine so far.


I got tired of iFit on my NordicTrack. Manual mode, a 400 m loop, and an
interface that kept asking me to subscribe. The console turns out to be an
Android tablet talking to a separate motor board, so I replaced what runs on
the tablet and left the motor board alone.

The belt and the deck now work with no login, no subscription and no internet.
Runs go to TrailMate if you connect it. I built it with Claude Code alongside me, and there's a
[full write-up of how the jailbreak works](https://theidea.works/blog/jailbreak-nordictrack-treadmill/)
if you'd rather read the story than the steps.

**[v0.8](https://github.com/keranm/strideApp/releases/latest)**, in daily use,
and it now pairs with Zwift over Bluetooth FTMS.

![STRIDE on a NordicTrack console](docs/screenshots/oval-trailmate.png)

**[More screenshots →](docs/GALLERY.md)**

---

## What's in here

| | |
|---|---|
| **`console/`** | The Android app that replaces iFit on the treadmill's own screen. Talks to the motor board over USB, drives the incline, runs your TrailMate workouts and routes (steering the belt by pace or heart rate), and draws them in the TrailMate app's design. |
| **`protocol/`** | The [FitPro serial protocol](protocol/FITPRO_PROTOCOL.md), decoded and written down, and its Gen 7 successor [FitPro 2](protocol/FITPRO2_PROTOCOL.md). If you're working on a different machine, start here. |

Routes, outdoor runs turned into a gradient profile the deck replays, are
cached on the console and will come from TrailMate.

---

## Will it work on my treadmill?

Honestly, maybe. It's proven on one machine, mine:

| | |
|---|---|
| Model | NordicTrack C 1750 |
| Generation | Gen 6, the embedded "CLASSIC" console |
| Motor board | FitPro, device id `0x04` |
| Reported ranges | incline −3 to +12 %, speed 1.6 to 20 km/h |

Other Gen 6 NordicTrack and ProForm consoles on the same board are probably
fine, because the protocol looks like a family rather than a single model, but
nobody has tried.

A second machine, a **Gen 7** NordicTrack X22i incline trainer (Android 13,
FitPro 2 board, incline −6 to +40 %, speed 1.5 to 20 km/h), is run on with
STRIDE driving its belt and deck.

**[treadmills/](treadmills/README.md)** has a page per generation and per
machine: board, protocol, quirks, and exactly what was tested. Add yours. You also need a console you can reach with `adb`, and that's
the part that varies most by model and year.

[`console/usbprobe`](console/usbprobe) asks your board what it is and changes
nothing. It's an app you install on the console, so it needs ADB and the iFit
software out of the way first, which makes it step 6 below rather than
something you can run today.

**Please open an issue with whatever it tells you,** working or not. A list of
known-good boards would be the most useful thing this project could have and it
doesn't exist yet. I'm not buying more treadmills to build one.

---

## Installing

**[docs/INSTALL.md](docs/INSTALL.md)** has the full step by step, but read the
banner at the top of this page first. Nobody who didn't already know the
answers has followed that guide yet, and it marks its own weak spots.

In outline:

1. **Factory reset the console.** Stay offline afterwards.
2. **Enable privileged mode.** Tap ten times, wait seven seconds, tap ten more,
   then answer the challenge code the console gives you.
3. **Force stop iFit Admin** (`com.ifit.eru`) and take away its two
   permissions, then force stop and uninstall iFit (`com.ifit.standalone`).
4. **Enable ADB over Wi-Fi.** Tap Build number seven times, turn on USB
   debugging, join your network.
5. **Run [`tools/unchain.sh`](tools/unchain.sh).** Disables the iFit packages
   and installs the launcher.
6. **Identify your board** with [`console/usbprobe`](console/usbprobe), which
   reads and changes nothing. Report what it says.
7. **Install the console app**, then set it up on its own screen. Either grab
   the signed APK from [the latest release](https://github.com/keranm/strideApp/releases/latest)
   and `adb install -r` it, or build your own with `console/stride/run.sh`.
   Pick one and stay on it — they're signed with different keys, so swapping
   later means uninstalling and losing your settings.

That's a treadmill with no subscription.

If you'd rather not drive it by hand, point Claude Code at this repo, give
it the treadmill's IP address, and ask it to follow the install guide over ADB.
That's how most of my own installs have gone.

---

## Configuration

**The console configures itself.** People, units, warm-up, TrailMate,
heart rate, display: all of it lives in Settings on the treadmill's own
screen. No config files, no rebuild.

---

## How it's put together

A few decisions that will save you reading the code to find them.

- **Kotlin owns the treadmill, HTML owns the screen.** The interface is
  HTML in a WebView, so you can design it in a browser. Tap SPEED+ and the
  belt speeds up, but the request goes through Kotlin first, which clamps it to
  whatever the board says it can do. A bad layout can't outrun the machine.
- **Never hand over a number without its age.** Health metrics that reset at
  midnight are withheld entirely if they haven't changed since midnight, rather
  than being passed on as today's. This one came from a real incident: the
  sensors hold yesterday's closing total and look exactly like today's running
  total, so yesterday's numbers were shown as though they were fresh.
- **Recording is per person, not per console.** Guests are never
  recorded. They're summarised at the end of a run and then forgotten.

---

## Developing STRIDE

You don't need a treadmill to work on STRIDE:

1. **Screens:** open `console/stride/app/src/main/assets/ui/trailmate.html`
   in a browser. It runs on fake data.
2. **The whole app:** run it in an Android emulator against a **simulated
   treadmill** that behaves like a Gen 7 board. `tools/sim.py` drives it:
   speed, incline, the safety key, workouts and heart-rate control.
3. **The real thing:** a console over `adb`, belt empty first.

```sh
cd console/stride && ./run.sh      # build, install, launch (JDK 17 + Android SDK)
py tools/sim.py on                 # debug builds: switch to the simulated treadmill
py tools/sim.py hr 0 --min 120 --max 140   # and hold a heart rate on it
```

**[docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)** covers setup on Windows, macOS
and Linux, the emulator, the simulator, debug and release builds, the checks
to run before anyone steps on a change, and troubleshooting.

---

## Setting up a new computer

STRIDE can be built on a Mac without installing Java or the Android SDK
there. The Gradle build runs in a Podman virtual machine called `stride`,
inside a container that has JDK 17 and the Android SDK (the `stride-dev`
image). The Makefile and `Containerfile` for that build are in
[treadmill-manager](https://github.com/remainstheday/treadmill-manager),
a private repository, so you need access to it. If you'd rather install the
toolchain on the Mac, follow [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)
instead.

**1. Install the tools.** You need [Homebrew](https://brew.sh) first.

```sh
xcode-select --install                                # git and make
brew install podman node gh
brew install --cask android-platform-tools            # adb
softwareupdate --install-rosetta --agree-to-license   # Apple Silicon only
```

Google publishes the Linux Android build tools only for x86-64. On Apple
Silicon, the container runs them through Rosetta.

**2. Clone both repositories side by side.**

```sh
mkdir -p ~/Desktop/development/nordiktrack && cd ~/Desktop/development/nordiktrack
git clone https://github.com/remainstheday/strideApp.git
gh auth login                                          # treadmill-manager is private
gh repo clone remainstheday/treadmill-manager
```

**3. Create the `stride` VM.**

```sh
podman machine init --cpus 4 --memory 8192 --disk-size 60 stride
podman machine start stride
```

If you skip this step, the Makefile creates the VM the first time it needs it.
It does not pass `--disk-size`, so the disk defaults to 100 GB.

**4. Bring the signing key over.** The console accepts an update to STRIDE
only if it is signed with the same key as the copy already installed.
Copy `stride-release.jks` from the old computer, for example to
`~/stride-release.jks`. Use a USB stick, AirDrop or a password manager, and
never commit it. Then create `console/stride/local.properties` in
`strideApp`. Git ignores this file.

```properties
stride.keystore=/Users/<you>/stride-release.jks
stride.keystore.password=...
stride.key.alias=stride
stride.key.password=...
```

If the key is lost, the only way to put a new build on the console is to
uninstall STRIDE first, and that erases its people and settings.

**5. Build.**

```sh
cd ~/Desktop/development/nordiktrack/treadmill-manager
make stride-release STRIDE_REPO=../strideApp   # signed with your key: what goes on the treadmill
make stride-apk STRIDE_REPO=../strideApp       # or a debug build, for the bench
```

Gradle runs under emulation, so builds are slow. A debug build took about
10 minutes and a release build about 13, and that was with the image and
Gradle's cache already in place. On a new computer, the first build also
builds the image and downloads the Android SDK and Gradle's dependencies, so
expect it to take longer. The cache is kept in the `stride-gradle` volume for
later builds. The APKs go to `console/stride/app/build/outputs/apk/`.

If you leave out `STRIDE_REPO`, the Makefile builds the copy of STRIDE inside
treadmill-manager (`treadmill-manager/stride`). That copy is maintained
separately and has features this repository doesn't, such as the live feed,
offline maps and Strava. Choose one copy for the console and keep using it.

**6. Install on the console.** First pair the Mac with the console over
Wireless debugging. Step 1.4 of [docs/INSTALL.md](docs/INSTALL.md) explains
how. Then run:

```sh
make stride-install STRIDE_REPO=../strideApp DEVICE=<console-ip>:<connect-port> \
     APK=../strideApp/console/stride/app/build/outputs/apk/release/app-release.apk
```

The connect port changes every time the console reboots. Read the current one
from *Developer options → Wireless debugging*.

**7. Work on the interface** (optional). This runs on the Mac and doesn't use
the VM:

```sh
cd ~/Desktop/development/nordiktrack/strideApp/console/stride/frontend
npm ci
npm test
npm run dev      # http://localhost:5173/trailmate.html
```

**When you're done**, stop the VM so it stops using its 4 CPUs and 8 GB of
memory. Stopping it keeps its images and caches.

```sh
podman machine stop stride
```

---

## Fork it

Please do. STRIDE is [Apache-2.0](LICENSE), so you can change it, ship it, sell
it and build something else out of it without asking me. There's no CLA and you
keep the copyright on whatever you write.

The thing I'd most like back is **what board your treadmill has**, working or
not. That list is one machine long today and it can only grow from other
people's treadmills. There's an
[issue template](https://github.com/keranm/strideApp/issues/new/choose) for it.

[CONTRIBUTING.md](CONTRIBUTING.md) covers getting set up, where things live,
how to redesign an interface in a browser without touching a treadmill, and the
rules I'd ask you to keep if you're changing anything that moves the belt.

---

## Thanks

**[nordictrack-ftms-bridge](https://github.com/ciarancoffey/nordictrack-ftms-bridge)**
by @[ciarancoffey](https://github.com/ciarancoffey). A couple of folks on reddit asked whether STRIDE could speak FTMS, which is the
standard Bluetooth service Zwift and friends use to talk to a treadmill, and
I took a look at Ciaran's project. This showed that YES an iFit Android console can be a Bluetooth LE *peripheral*, not just a
central. Using that as inspiration I coded up a working FTMS implementation

That project is AGPL-3.0 and STRIDE is Apache-2.0, so no code moves between
them. FTMS is a published Bluetooth SIG specification, and anything built here
gets built from the spec.

The install guide's [own credit](docs/INSTALL.md#credit) covers the community
Gen 6 modding guide that steps 1.1 to 1.4 follow.

---

## Licence

[Apache-2.0](LICENSE). No warranty, and see [SAFETY.md](SAFETY.md).

STRIDE is an independent project, built for compatibility with hardware its
authors own. Not affiliated with or endorsed by iFIT, ICON Health & Fitness,
NordicTrack, ProForm or Apple. Trademarks belong to their
owners and are used here only to say what this works with.

This repository contains no code from any of those companies.
