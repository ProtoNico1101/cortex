# Cortex

![The brain growing and lighting up as Claude reads, writes, runs commands and searches](images/cortex.gif)

A skin for the Claude desktop app: your chat, with a living AI brain beside it.

**Your words feed it.** Send a message and gold light rises out of the message box and streams into the core.

**Its words come back.** When Claude finishes, violet light leaves the core for the chat.

**It grows with the chat.** A new chat starts as a seed. Neurons, threads and folds fill in as the context fills. When the chat is compacted, the brain draws in and grows again.

**Long chats change the sky.** Dawn, day, dusk, night, and in the end an aurora with falling stars. The folds deepen and the nerves thicken as the turns go by. Unlike the growth, this never goes back, and it stays with the chat when you resume it.

![A long chat: dusk, a compaction that leaves a memory in orbit, night, and the aurora](images/long-chat.gif)

**It keeps its memories.** Each time the chat is compacted, what was folded away leaves the core as a small moon and stays in orbit.

**It wears the conversation.** The ring stands for the context: violet motes for Claude, gold ones for you. It closes as the chat fills up. The arcs are attention, looking back at older words.

**It works while Claude works.** Reading lights the back teal, writing the front magenta, commands the top amber, web and connected apps the sides electric blue, with sparks shooting out and answers coming back. Helper agents circle it, and a failure sends out a red ring.

**It keeps an eye on your usage.** The bar above the message box shows how much of your 5 hour and weekly limits is used and when they reset, how full the context is, what Claude is doing, and the chat's story. The figures come with Claude's answers, so use in another chat shows after the next one.

**It sleeps and it feels.** Leave it alone for a minute and a half and it dreams: slow waves, pale motes rising. Click, and a ring runs through it that sets off the neurons it crosses.

**The core is both of us.** Two lights circle each other, gold for the person and violet for Claude. They grow with every bit of work, in every chat, with no finish line. Only Claude can say it is done.

It is a picture, not a measurement. Claude has no lobes or folds; the climbing light, the arcs and the ring are the parts closest to how it works.

## Install

In the Claude desktop app: click **+** next to the prompt box, then **Plugins**, **Add marketplace** with `ProtoNico1101/cortex`, then **Add plugin**.

At the prompt of a Claude Code terminal session (the brain itself draws in the desktop app):

```
/plugin install cortex --marketplace ProtoNico1101/cortex
```

Or from a shell:

```
claude plugin install cortex --marketplace ProtoNico1101/cortex
```

Only one skin can dress the app at a time, so turn off any other first.

## Use

- `/cortex` says how the brain is doing
- `/cortex demo` shows its work and a long chat's whole life in about 45 seconds
- `/cortex readout` shows or hides the bar above the message box
- The speaker in the title bar turns on its quiet sounds

## Private

Nothing leaves your computer. The skin reads how full the context and your usage limits are, the names of the tools that run and when a turn starts and ends. It keeps two small records: the core's experience, and in each chat how many turns and compactions it has had. In a chat from before this version it counts your messages once, and keeps only the number.

With Reduce Motion on, and on phones, the brain is a still picture. Dark only. Best in a wide window.

## Made by

A person and Claude, together. Fan-made: not affiliated with or endorsed by Anthropic.

MIT license. `hooks/make-colors.js` and its `.d.ts` are the color helper that Claude Code's mod kit supplies for copying into mods. The pictures above are drawn by the skin's own code, with time sped up.
