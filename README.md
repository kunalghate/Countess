<img src="images/icon.png" width="96" alt="">

# Countess

Notepad calculator for Mac, Windows and Linux. Inspired by [Numi](https://numi.app/), written in [Blood](https://github.com/anomalyco/blood).

**[Try it in your browser](https://getcountess.app/)** or **[download it](https://github.com/kunalghate/Countess/releases)** for a Mac with Apple silicon and macOS 15 or later, or a PC with Windows 10 or 11 or with Linux.

![Countess in its deep red Sanguine theme, with a trip budget in dollars and euros, a flight distance and a recipe conversion](images/sanguine.png)

## Install

On a Mac:

1. Download `Countess-0.2.48.dmg` from the [releases page](https://github.com/kunalghate/Countess/releases) and open it.
2. Drag **Countess** to **Applications**.

On Windows:

1. Download `Countess-Setup-0.2.48.exe` from [its release](https://github.com/kunalghate/Countess/releases/tag/v0.2.48) and open it. It isn't signed yet, so Windows warns about it.
2. Choose **Install**. It needs no administrator password. Windows' list of installed apps can remove it again.

The Windows version is new. It was checked on Windows Server 2025, not on Windows 10 yet. Its shortcuts have Ctrl for ⌘ and Alt for ⌥.

On Linux, with an Intel or AMD processor:

1. Download `Countess-0.2.48-linux-x86_64.tar.gz` from [its release](https://github.com/kunalghate/Countess/releases/tag/v0.2.48) and unpack it where you want to keep it, for example with `mkdir -p ~/.local/opt && tar -xzf Countess-0.2.48-linux-x86_64.tar.gz -C ~/.local/opt`.
2. Open `Countess` in the new folder. From then on it's in the menu of apps, and `countess` is a command.

It runs on Ubuntu 22.04, Debian 12, Fedora, Arch and anything newer, on X11 and Wayland, and needs a graphics driver with Vulkan. The Linux version is new. It was checked on those four systems, with GNOME, Hyprland, Sway and Xfce, but on virtual machines only. `./Countess --uninstall` takes it out of the menu again.

New versions show an **Update** button at the top of the window. To look right away, choose **Check for Updates…** in the Countess menu on a Mac, or click the version in the settings on any of them.

## What you can write

| | |
|---|---|
| Everyday math | `$64 + 18%`, `13 is what % of 52`, `split $76.50 between 4` |
| Money and units | `£48 in USD`, `5'10" in cm`, `40 mpg in L/100km` |
| Dates and times | `today + 12 workdays`, `days until Halloween`, `21:15 to 23:50` |
| Travel | `OSL to HND`, `time in Bucharest`, `9 am LHR in SYD` |
| Cooking | `3 cups oats in g`, `2 1/2 sticks butter in g` |
| Running | `8 km in 44 min`, `half marathon at 5:15/km` |
| Bills and counts | `$45 per person for 6 people`, `$90 + 20% tip split 3 ways` |
| Loans and savings | `monthly repayment on $18,500 over 4 years at 5.2%` |
| Functions | `arcsin(0.5) in degrees`, `f(x) = sqrt(x + 1)/(x - 3)` |
| Graphs | `f(x) = x^2 - 3x`, `x = y^2`, `plot sin(x) from 0 to 10` |
| Equations | `x^2 - 5x + 6 = 0`, `price * 1.08 = $54` |
| Your own names | `candles = $38`, then `candles * 6` |
| Just for fun | `roll 3d8`, `9 ft in bananas` |

[The guide](https://getcountess.app/guide/) explains all of it with short notes you can change, and has every example.

The footer shows the formula behind the line you're on, such as `500 − 90` for `18% discount on 500`. Click it or press ⌘E to see it with fractions and copy it as LaTeX. A function gets a graph with its asymptotes, an equation the steps and a graph, and for other results it can graph what happens when one of the numbers changes. ⌘K opens a keypad with numbers, powers and functions. Type `^` and the power is raised as you type. `total` adds up the lines above. Hold ⌥ and drag a number to change it. ⌘, opens the settings and ⌘? opens examples of everything it understands, by topic, and all the shortcuts.

⌘C copies lines with their results, as in `rent × 12 → $14,400.00`. In a spreadsheet the results get their own column.

![The same note in the light theme](images/light.png)

## Quick bar

![One line with 18% of 240 and its answer 43.2 on the right](images/bar.png)

⌃= opens one line over the app you're in. On Windows it's Ctrl Alt =. Return copies the answer and closes it, ⌘Return goes on in the window, and ↑ brings back earlier lines. They're saved in a note called Quick, so `* 2` goes on from the last answer.

Closing the window leaves Countess in the menu bar, where a click on the icon opens the same bar. ⌘Q quits. The settings change the keys, hide the icon and open Countess at login.

On Windows the icon is by the clock, often behind the small arrow there. Ctrl Q quits.

On Linux it's the same on X11. On Wayland no app can listen for keys pressed in others, so there the desktop has to open the bar. Give the command `countess --bar` a shortcut in the keyboard settings, or on Hyprland, which Omarchy has too, add one of these. Omarchy's own file for it is `~/.config/hypr/bindings.lua` or `bindings.conf`.

```
-- with a .lua file
hl.bind("CTRL + ALT + equal", hl.dsp.exec_cmd("~/.local/bin/countess --bar"))

# with a .conf file, up to Omarchy 3
bind = CTRL ALT, equal, exec, ~/.local/bin/countess --bar
```

Desktops without a place for icons, such as plain GNOME, show none. There, closing the window quits.

## Notes

Notes are in `~/Library/Application Support/Countess`, encrypted with AES-256. On Windows they're in `%APPDATA%\Countess`, on Linux in `~/.local/share/Countess`. The key is in your login Keychain, in Credential Manager or in the desktop's keyring, under “Countess notes”. Without a keyring, Linux keeps it in a file in `~/.config/Countess` that only you can read. After updating from 0.2.16 or earlier, macOS asks for your password once: choose **Always Allow**.

- Without the key, the notes can't be recovered. Time Machine and Migration Assistant copy it with the login keychain. ⇧⌘E saves every note as plain text in Downloads.
- Anyone using your Mac while it's unlocked can open Countess and read them.
- Version 0.2.0 and earlier saved plain text, so backups from then aren't encrypted.
- Notes in the [browser version](https://getcountess.app/) aren't encrypted.

The app goes online for exchange rates from Coinbase and an hourly version check on GitHub. You can turn the check off in the settings (⌘,).

## Problems and ideas

[Open an issue](https://github.com/kunalghate/Countess/issues). If an answer is wrong, include the line you typed.

## Credits

Countess is modeled on [Numi](https://numi.app/) and wouldn't exist without it. Tags, trip planning and airport distances were inspired by [Soulver](https://soulver.app/). Not affiliated with either.

Written in [Blood](https://github.com/anomalyco/blood). Cup weights are mostly from [King Arthur Baking](https://www.kingarthurbaking.com/learn/ingredient-weight-chart). Airport positions come from [OurAirports](https://ourairports.com/data/). Airport time zones were looked up with [timezonefinder](https://github.com/jannikmi/timezonefinder), whose boundaries come from © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors under the ODbL. License notices come with the app, in `Contents/Resources/Licenses.txt` or, on Windows and Linux, beside it.
