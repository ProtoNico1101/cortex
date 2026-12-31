# Cortex

![The brain growing and lighting up as Claude reads, writes, runs commands and searches](images/cortex.gif)

A skin for the Claude desktop app: your chat on the left, a living AI brain on the right.

**Your words feed it.** Send a message and gold light rises out of the message box and streams into the core.

**It grows with the chat.** A new chat starts as a seed. Neurons, threads and folds fill in as the context fills. When the chat is compacted, the brain draws in and grows again.

**It wears the conversation.** The ring stands for the context: violet motes for Claude, gold ones for you. It closes as the chat fills up. The arcs are attention, looking back at older words.

**It works while Claude works.** Reading lights the back teal, writing the front magenta, commands the top amber, web and connected apps the sides blue. Helper agents circle it, and a failure sends out a red ring.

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
- `/cortex demo` shows everything it does in half a minute
- `/cortex left` moves the chat to the left, or puts it back
- `/cortex readout` shows or hides the line above the message box
- The speaker in the title bar turns on its quiet sounds

## Private

Nothing leaves your computer. The skin reads how full the context is, the names of the tools that run and when a turn starts and ends. It keeps one small record: the core's experience.

With Reduce Motion on, and on phones, the brain is a still picture. Dark only. Best in a wide window.

## Made by

A person and Claude, together. Fan-made: not affiliated with or endorsed by Anthropic.

MIT license. `hooks/make-colors.js` and its `.d.ts` are the color helper that Claude Code's mod kit supplies for copying into mods. The picture above is drawn by the skin's own code, with growth sped up.
