# Reading the gateway: the record

The dated record behind `.claude/rules/gateway.md`. A rule says what holds
now; an entry here says what was measured, and what was refused, on its
day. When the two disagree, the rule is right and this file is history.

## What was measured, and on what

**One gateway, one day.** Everything below was measured on 2026-12-28 on
the owner's system, by scripts run on a computer of the home network,
which read and, once, switched the live stream (below): an IQ Gateway on
firmware `D8.3.6022`, single phase, with production and net-consumption
meters, no storage meter, and one IQ Battery. No other layout was read:
none without a battery, without consumption meters or on three phases.
What the gateway answered stays on the owner's machine and is copied
nowhere: one of its answers names every device by its serial number. The
figures of the suites are made up.

**One address holds the screen.** `/ivp/livedata/status` answered in 40 to
185 ms and holds what the status screen of the Enphase app shows. Under
`meters`: a power for `pv`, `grid`, `storage` and `load` (`agg_p_mw`,
milliwatts), how full the battery is (`soc`, a percentage), the energy it
holds (`enc_agg_energy`, watt-hours) and the stamp of the figures
(`last_update`, seconds since the epoch, on the gateway's clock). The
connector reads those seven and nothing else of an answer that holds more:
the figures of each phase, the apparent powers, the relays, the gateway's
counters.

**Every power is counted toward the home.** On every sample the four
balance to the milliwatt: `load` is `pv` plus `grid` plus `storage`. So
the grid's power is positive when the home imports, and the battery's
negative when it charges. A caller is handed no sign: each flow is told
twice, once per direction, and the direction that does not hold reads 0.
`load` is the gateway's own sum, not a measure, which the bursts below
showed. `total-consumption` in `/production.json` leaves the battery out
(it is production plus net), and was left for that.

## Fresh, without the stream

**The figures are fresh with the live stream off.** The local API has a
switch, `POST /ivp/livedata/stream`, and the first script written against
this gateway kept it on while it read. Whether it is needed was
measured with no other client on the gateway, which its own counters
showed (`counters.rest_Status` grew by one at each read of the run, and
`counters.sc_SendStreamCtrl` by one at each switch): with the stream off,
the stamp went on with each read for thirty seconds and the powers
followed `/ivp/meters/readings`, which is always live; then, after sixty
seconds in which nothing was read at all, the first read was stamped about
two seconds before and its powers were within 1 % of the meters'. With
the stream on, the age was the same. So the connector reads with plain
`GET`s, and writes nothing.

**Two reads, and a stamp that moved.** One thing was not measured: a
silence longer than sixty seconds, where the reads of a widget are
minutes apart. The guard stands for it. The gateway is read twice, a
second apart, and what is answered is a read whose stamp is no longer the
first one's. On that run the stamp went on by one each second, so a
second is what a gateway that renews its figures needs; one that holds
them is read three times more, a second apart, and the call then says
that the figures stand still, where it would have told old ones as the
moment. The stamps are held to differ, not to grow: a gateway whose clock
was set back renews its figures as well. What a stamp that moved proves is
that the gateway is renewing them, not that each changed: twice, while the
gateway was busy, two samples a second apart held the same powers under
two stamps.

**No other clock judges a stamp.** The gateway's clock ran 19 s ahead of
the computer's that read it. A stamp held against the Worker's clock
would call every answer old, or an old one fresh. The answer carries no
time for the same reason.

**The bursts, unexplained.** Twenty seconds after the measuring script
switched the stream off, the battery, which was charging slowly,
discharged in bursts close to its rated power for at least seven seconds,
and the grid meter showed an export meanwhile: the meters saw it, so it
happened. It was charging again a minute later. Whether the switch caused
it is not known, and is not to be found out by switching again: a
battery in use is no test bench. It is one more reason the connector
switches nothing. During the bursts `load` read wrong once, by several
kilowatts: the battery's figure it is summed from was a few seconds older
than the meters'. The connector tells `load` as read, and says so here.

## What was left out

**No daily total.** On this firmware the counters of a day cannot be
used: `whToday` and `whLastSevenDays` of the production and
total-consumption meters equal `whLifetime`, the net-consumption meter
gives 0, and so does `/api/v1/production`. The pyenphase project's "Known
issues" page says the same of firmware 8.3.5528. One figure looked
plausible, `production.pcu.wattHoursToday` of `/ivp/pdm/energy`, for the
inverters alone, and where its day begins is not verified. A day's totals
would be sums the connector keeps itself, which takes a store and a
schedule: left for later, the owner's call.

**The battery's own address.** `/ivp/ensemble/power` gives the battery's
power too, under a key spelled `devices:`, colon included. On three
samples it read 20 W apart from the live data's figure. The connector
uses the live data's, the one that balances with the others.

## The token

The gateway takes, as a bearer, a JWT that Enphase issues to the owner of
the system at `https://entrez.enphaseenergy.com`, for one year by
Enphase's word. Its payload holds when it ends (`exp`) and the name of
the Enphase account. The connector reads `exp` alone, to say how many
whole days are left: it has no key to check the signature with, and no
use for the verdict, which is the gateway's. Renewing it takes the
account's password, which the owner keeps on their own computer (their
decision, 2026-12-27): the Worker holds the token and nothing that makes
one. So the token ends, once a year, and the answer is where its owner is
told (`tools.md`).

## How a read fails

Five ways, each with one text (`failures.ts`), because who reads it is a
widget, or Claude relaying it to a person: out of reach (the request
failed on its way), too slow (the call's signal ended it), figures that
stand still, a token refused (`401`), an answer that cannot be read (any
other status, a body that is no JSON, or JSON without one of the seven).
The first three say that nothing is gone, so that nobody is told the
system no longer exists; the fourth names who can act, and the secret to
change. An answer that cannot be read is named by its address, then its
status or the fields it missed, never by a value: the suite holds that no
failure carries the token, with all that was thrown under it.

The five are named in two more places, where they are read first: the
server's `instructions` and the README. Each left some out until the
review of pull request #1 (2026-12-28, `tools.md`): a rule now ties the
two lists to `failures.ts`.

## Not verified yet

- The gateway through the tunnel: nothing was read that way.
- A read after more than sixty seconds of silence.
- What a gateway answers to a token it refuses. The connector takes `401`
  for it, as the pyenphase project does.
- What the `GATEWAY` binding throws when the tunnel or the gateway is
  down. Whatever it is reads as out of reach, unless the call's time is
  out.
- A system with no battery, no consumption meters or three phases. A
  field it lacks is told as an answer that cannot be read, which names
  the field.
- The moment each day, shortly after 23:00 local time, when a gateway
  stops answering, by the pyenphase project's page.
- How long a read takes through the tunnel. A call has twelve seconds for
  four reads at most and three seconds of waiting between them.
