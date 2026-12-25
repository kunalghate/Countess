<img src="images/icon.png" width="96" alt="">

# Countess

A notepad that calculates, for Mac. Write as you would on paper, and each line's result appears on the right.

**[Download the preview](https://github.com/kunalghate/Countess/releases)** for Macs with Apple silicon (M1 or later) and macOS 15 or later.

![Countess in its deep red Sanguine theme, with a trip budget in dollars and euros, a flight distance and a recipe conversion](images/sanguine.png)

## Install

1. Download `Countess-0.1.0.zip` from the [releases page](https://github.com/kunalghate/Countess/releases) and open it.
2. Move **Countess** to your Applications folder.
3. Open it. macOS will say it can't check the app, because this preview isn't registered with Apple. Click **Done**.
4. Open **System Settings → Privacy & Security**, scroll down to the message about Countess, and click **Open Anyway**.

You only need steps 3 and 4 the first time.

## What you can write

| | |
|---|---|
| Everyday maths | `$100 + 8.5%`, `20 is what % of 200`, `split $90 between 3` |
| Money and units | `$30 in EUR`, `6 ft 2 in in cm`, `30 mpg in L/100km` |
| Dates and times | `today + 3 workdays`, `days until Christmas`, `17:30 to 20:45` |
| Travel | `JFK to SFO`, `time in Tokyo`, `3 pm JFK in LHR` |
| Cooking | `2 cups flour in g`, `1 1/2 sticks butter in g` |
| Running | `10 km in 50 min`, `marathon at 5:30/km` |
| Loans and savings | `monthly repayment on $10,000 over 6 years at 6%` |
| Your own names | `rent = $1200`, then `rent * 12` |
| Just for fun | `roll 2d6`, `6 ft in bananas` |

`total` adds up the lines above. Hold ⌥ and drag a number to see everything that depends on it change. Press ⌘? in the app for all the shortcuts.

![The same note in the light theme](images/light.png)

## Your notes stay on your Mac

Notes are plain text files in `~/Library/Application Support/Countess`. The app goes online only to fetch exchange rates from Coinbase, and that request contains nothing from your notes.

## Problems and ideas

[Open an issue](https://github.com/kunalghate/Countess/issues). If an answer is wrong, please include the line you typed.

## Credits

Written in [Blood](https://github.com/anomalyco/blood). Airport positions come from [OurAirports](https://ourairports.com/data/). Airport time zones were looked up with [timezonefinder](https://github.com/jannikmi/timezonefinder), whose boundaries come from © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors under the ODbL. License notices are inside the app, in `Contents/Resources/Licenses.txt`.
