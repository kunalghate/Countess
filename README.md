<img src="images/icon.png" width="96" alt="">

# Countess

Notepad calculator for macOS. Inspired by [Numi](https://numi.app/), written in [Blood](https://github.com/anomalyco/blood).

**[Try it in your browser](https://kunalghate.github.io/Countess/)** or **[download the preview](https://github.com/kunalghate/Countess/releases)** (Apple silicon, macOS 15 or later).

![Countess in its deep red Sanguine theme, with a trip budget in dollars and euros, a flight distance and a recipe conversion](images/sanguine.png)

## Install

1. Download `Countess-0.2.5.zip` from the [releases page](https://github.com/kunalghate/Countess/releases) and open it.
2. Move **Countess** to your Applications folder.
3. Open it. macOS will say it can't check the app, because this preview isn't registered with Apple. Click **Done**.
4. Open **System Settings → Privacy & Security**, scroll down to the message about Countess, and click **Open Anyway**.

You only need steps 3 and 4 the first time. When there's a new version, an **Update** button appears at the top of the window.

## What you can write

| | |
|---|---|
| Everyday math | `$64 + 18%`, `13 is what % of 52`, `split $76.50 between 4` |
| Money and units | `£48 in USD`, `5 ft 9 in in cm`, `40 mpg in L/100km` |
| Dates and times | `today + 12 workdays`, `days until Halloween`, `21:15 to 23:50` |
| Travel | `OSL to HND`, `time in Bucharest`, `9 am LHR in SYD` |
| Cooking | `3 cups oats in g`, `2 1/2 sticks butter in g` |
| Running | `8 km in 44 min`, `half marathon at 5:15/km` |
| Loans and savings | `monthly repayment on $18,500 over 4 years at 5.2%` |
| Your own names | `candles = $38`, then `candles * 6` |
| Just for fun | `roll 3d8`, `9 ft in bananas` |

The bottom of the window shows the sum behind the line you're on, such as `$100 − 10%` for `10% discount on $100`. Click it or press ⌘E to see it with fractions and copy it as LaTeX. `total` adds up the lines above. Hold ⌥ and drag a number to see everything that depends on it change. Press ⌘? in the app for all the shortcuts.

![The same note in the light theme](images/light.png)

## Your notes stay on your Mac

Notes are in `~/Library/Application Support/Countess`, encrypted with AES-256. The key is in your login Keychain under “Countess notes”, and only Countess can read it without your password. After each update macOS asks for that password once: choose **Always Allow**.

- Notes from 0.2.0 and earlier are encrypted the first time 0.2.1 opens. Backups you made before that still have them as plain text.
- Anyone using your Mac while it's unlocked can open Countess and read them.
- Without the key nobody can read the notes, including you. It's part of the login keychain, which Time Machine and Migration Assistant copy. For a separate backup, ⇧⌘E saves every note as plain text in Downloads.
- Notes in the [browser version](https://kunalghate.github.io/Countess/) aren't encrypted.

The app goes online for two things: exchange rates from Coinbase and, once a day, the newest version's number from GitHub. Neither request contains anything from your notes. To turn off the version check, press ⌘? and click **Updates**.

## Problems and ideas

[Open an issue](https://github.com/kunalghate/Countess/issues). If an answer is wrong, please include the line you typed.

## Credits

Countess is modeled on [Numi](https://numi.app/) and wouldn't exist without it. [Soulver](https://soulver.app/) is the other big influence. Countess isn't affiliated with either.

Written in [Blood](https://github.com/anomalyco/blood). Cup weights are mostly from [King Arthur Baking](https://www.kingarthurbaking.com/learn/ingredient-weight-chart). Airport positions come from [OurAirports](https://ourairports.com/data/). Airport time zones were looked up with [timezonefinder](https://github.com/jannikmi/timezonefinder), whose boundaries come from © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors under the ODbL. License notices are inside the app, in `Contents/Resources/Licenses.txt`.
