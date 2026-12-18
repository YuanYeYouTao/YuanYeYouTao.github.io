---
title: From “What’s an agent?” to exploring digital life
description: I studied math and couldn’t code. In two months, my QQ bot grew into an agent with an identity, memories, and a will of her own. Along the way I built a Planner and scrapped it, tore out my web search router, and took a threshold from 80 to 0 and back to 80 before turning the whole thing into a dynamical system.
pubDate: 2026-09-28
cover: /art/cover.webp
tags: [Yuki, AI Agent, Dev Notes]
---

A little background first. I studied math in college. I had no computer science background, couldn’t code, and was starting from scratch. Until July of this year I’d have had a hard time explaining what an agent even was.

All I wanted when I started [Yuki](https://github.com/YuanYeYouTao/Yuki) was a bot in our QQ group chat who’d remember everyone. Two months later, she has an identity, long-term memories, relationships, and a workspace where she can write code and run tasks. She even decides when to speak up. Somewhere along the way, building a chatbot became a way for me to explore digital life.

Coding agents wrote almost all the code. My job was to figure out what I wanted, write the specs, check the results, and decide what to delete.

## How big is Yuki?

Here’s where things stood on September 27, just over two months after the first commit on July 23.

- **749 commits** and 131 PRs (numbered up to #156). The latest stable release was 3.8.4. I’d just opened a draft PR for the WebUI.
- The main branch had **1,190 text files and roughly 300,000 lines**. Python accounted for 880 files and about 256,000 lines, documentation another 200 files and about 37,000 lines.
- Across the project’s history I’d added about 530,000 lines and deleted about 220,000. Counting the unmerged WebUI and the separate semantic participation library, we’d written roughly **600,000 lines** all told.
- CI ran over 1,400 tests. It started with 36.

[My previous post](https://github.com/YuanYeYouTao/YuanYeYouTao.github.io/blob/815ca20825bed0d3ed5c962fefcbf094526b8964/src/content/blog/introducing-yuki.md) covered what Yuki can do. This one is about **how she got here**. Rereading a hundred-odd PRs, I kept coming back to a handful of questions. I’d build something, find out why it didn’t work, and tear it out again.

## A quick timeline

| Dates | Version | What I was working on |
| --- | --- | --- |
| 7/23–7/25 | 0.1 → 1.0 | A data model centered on people, a permanent event ledger, the first memory system |
| 7/25–7/29 | 1.1 → 1.9 | One or two releases a day. Search, relationships, vision, automation, Planner, plugins, stickers, voice |
| 7/30 | 2.0 | First big round of deletions. Planner gets the final say |
| 7/30–8/15 | 2.1 → 3.5 | MCP, a memory rewrite, reflection and Dream, a formal release process |
| 8/17 | 3.6.0 | **Removed Planner** and switched to Conversation Runtime |
| 8/18–8/21 | 3.6.1 → 3.7.1 | Summaries for long conversations and a string of “money-burn” hotfixes |
| 8/25–8/27 | 3.8.0 → 3.8.1 | Canonical identity. One database, one permanent Yuki |
| 9/09–9/20 | 3.8.2 → 3.8.3 | Memory reliability, native vision, a persistent workspace, Work and subagents |
| 9/20–9/25 | 3.8.4 | Explicit messaging, SELF, semantic participation |
| 9/26–9/27 | (main) | Multiple providers’ protocols, the Control Plane, execution traces, a WebUI draft |

I’ll follow each thread in order from here. The dates overlap across threads.

## 1. Who gets to decide? The life of Planner

For the first half of the project, Planner shaped almost every part of Yuki’s architecture.

### One agent and a small decision

Version 1.0 was simple. Direct messages and @mentions went straight to the main agent. Other group messages accumulated for eight seconds. The model only got to decide whether to speak if someone was replying to Yuki, mentioned her by name, asked a question, or said something related to a memory. In 1.5 I added a way to pick moments for Yuki to join in on her own, complete with confidence scores, cooldowns, and an hourly cap.

The rules piled up. Yuki still butted in at odd moments and said nothing when someone expected a reply.

### Planner comes first in 1.6

I did a “Planner-first rewrite” in 1.6.0. When I asked GPT how to design a group chat bot, it pointed me to [MaiBot](https://github.com/Mai-with-u/MaiBot). I based my design on its planner. A small, inexpensive model would go first and plan the turn for the main agent.

- Should Yuki `reply`, `wait`, or stay `silent`?
- What’s the intent? Should she send one message or break it up the way people do in chat? Should she quote someone’s message in her reply?
- Which groups of tools should she have access to this turn?

Planner had no tools. It couldn’t write the final response or change permissions. Its only output was a strict `TurnPlan`. It sounded tidy. I could test decision-making and execution separately. In 1.9 the `TurnPlan` schema became the authority on structure, with tool selection limited to `inherit`, `none`, or `read_only`. In 2.0 I went further and deleted the candidate selector from 1.5 along with all its counters. **Planner now made every decision about whether and how to respond in ordinary chat.**

### The cracks started showing

Each decision Planner made risked depriving the main agent of something she’d need later.

- **1.7.1** — Planner could still pick `silent` when someone @mentioned Yuki. I had to make the backend require a reply on explicit triggers, taking that decision away from Planner.
- **#5 / #6** — If Planner omitted `tool_selection`, a bug cleared the entire tool set. Without `memory_change`, the main agent could only save memories some of the time.
- **3.3.0** — Anything resembling an automation request got restricted to `automation`. Even if someone just wanted a quick lookup, the `web` tools had vanished and the model reported `unknown_capability`.
- **3.4.0** — I backed off. Planner’s selection now determined only the first batch of tools. The main agent could ask for more via `request_tools`.

By then Planner had gone from making decisions to giving advice. I was still paying for an extra model call every turn, and it could still go wrong.

### Taking it out in 3.6.0

The first line of 3.6.0 (#32) reads **“Replace the mandatory Planner with Conversation / Memory / Capability Runtime.”** Direct messages, @mentions, and replies to Yuki went straight to the main agent. Spontaneous participation in groups used local scoring and defaulted to read-only access. I also cut the Flash model’s tool selection job. The database migration dropped Planner’s stored data outright and explicitly ruled out downgrades.

That PR came to +26,811 / −9,531 lines.

What finally made up my mind was the token bill. Even a cheap Planner has to read a copy of the context and produce a structured plan every turn. I’d already put it on a diet in 3.0.2, cutting average output from about 403 tokens per call to 225. Then I did the math. Planner was using twice as many tokens as the main model. If a preliminary routing step costs more than the model doing the actual work, something’s gone seriously wrong with the architecture.

Planner had also grown far too big. By 3.6 it had worked its way into message handling, context assembly, tool declarations, automation, plugin signals, even tables of its own in the database. Taking it out was much harder than putting it in.

I still think it can make sense to ask another model for a judgment first. That’s what Jev does for semantic participation later in this story. Plenty of people use Jev to assess every message, so you could certainly use it as a planner. Jev is cheap. With only $5 in free credit, I wanted it cheaper still, so I tried to keep calls to a minimum. Planner had a cost I couldn’t get around. Every single turn, it had to write the main model a complete plan.

### Then I got rid of dynamic tool loading too

Once Planner was gone, the main agent used `request_tools` to search for tools with FTS5. Clever, I thought. Then I ran into prompt caching, the next thread in this story. Every change to the tool list broke the cached prefix.

Over the next month I froze the tool list in stages. The 3.7 releases pinned the initial `tools[]` (#43, #48). In #66 every entry point started declaring the same full set of tools, 168 at the time. In #104 I removed the fallback for loading tools dynamically. Finally, #154 took out the whole mechanism that let `request_tools` expand the schema on the fly, a net deletion of 1,049 lines.

Looking back, Planner, the tool selection model, and dynamic tool loading each added another layer in front of the main model. Each cost tokens, failed in its own way, and kept changing the shape of requests. I eventually deleted all three. Today the main agent sees the full, fixed tool list from the start and decides what to do. The backend checks permissions at execution time.

## 2. Burning money for a week with the prompt cache

Yuki runs mostly on DeepSeek. Its prefix cache is cheap and unforgiving. Change one byte of the prefix and you pay the uncached rate for everything after it.

When I added summaries for long conversations after 3.6, the cache hit rate plummeted. From August 19 to 21 I shipped over a dozen hotfixes. The PR for 3.7.1 (#44) was literally titled **money-burn hotfixes**. Those PRs read like a checklist of ways to change a prefix without realizing it.

- **The start of the history kept moving.** I was taking a fresh slice from the end every turn. Of course the prefix kept changing. In 3.6.2 I pinned the start to `coverage_end`, the point the summary had reached (#34).
- **Output cleanup was changing the history.** The model would occasionally echo a `>` at the start of a line. Stripping it out of the history changed content that was already cached. Now I strip it only when sending to QQ and leave the history alone (#38).
- **Tool declarations varied by entry point.** Background plugin turns declared zero tools, group chat turns three. Switching between the two kept breaking the prefix. Every entry point now declares the same `tools[]`. Plugin turns still can’t actually call them (#38, #41, #43).
- **The summarizer was too eager.** The foreground loop compressed the history as soon as it grew past the window of recent messages, rewriting the summary every turn. I added hysteresis so the excess could build up before triggering compression (#39). The thresholds took a few tries too. I went from 32 messages / 1,600 characters to 768 + 512, then 256 + 1,024 (#40), then 128 + 384 (#48).
- **Spontaneous turns and @mentions had different request shapes.** In #49 I gave them the same prefix structure and write permissions. I was aiming to get the next user turn after a spontaneous one back to about a 90% hit rate.

In #58 I wrote down a principle. **The invariant is a stable prefix. A hit rate alone can’t tell you whether to ship.** Hit rates depend on real traffic. Prefix stability is something I can control and test. From then on, every PR that touched request assembly compared prefixes field by field in the actual HTTP payloads for two protocols. When I added subagents in #73, they got a 98.3% hit rate with a warm cache. The main agent, our control, got 99.6%.

For an agent that runs over the long haul, the **shape** of a request matters as much as what’s in it.

## 3. Web search comes full circle

I’ve probably reworked web search more often than anything else, only to end up back where I started. Half the time I was chasing changes to DeepSeek’s API.

1. **1.1** — I plugged in Tavily. The backend rendered sources, and the model couldn’t put together its own links.
2. **3.3.0** — On July 31, DeepSeek updated V4-Flash and released a Responses API specifically for Codex. It spoke its own dialect of the protocol, but it had native, server-side `web_search`. I got to work right away. Version 3.3.0 shipped on August 4 with a `WEB_MODE` setting that could try native search first and fall back to Tavily.
3. **3.3.1** — Some sites were unreachable from DeepSeek’s servers. My local proxy couldn’t help. I added a `WebProviderRouter` to send specific domains to Tavily and allow one fallback if native search failed.
4. **3.4.0** — Another routing rule. Use Tavily whenever a message contains “Tavily,” “Tavility,” or the Chinese transliteration “Taweili.” (Yes, even misspellings and phonetic renderings got their own handling.)
5. **#64** — On September 10, DeepSeek released V4.1 and routed all the old model names to it. Its Responses API had dropped the built-in `web_search`. I found out when Yuki suddenly lost internet access that day. Even worse, my probes still got HTTP 200. The server just silently ignored the search tool. That same day I deleted the router, the logic that picked a backend based on message content, and the automatic retries on a different backend. I made `web_search` available from the first turn and pinned production to Tavily.
6. **#74** — DeepSeek Flash could use the official search service through a different API format. I built a bridge I could **take out again**. The main agent kept exactly the same protocol and tool declarations. Only the backend inside `web_search` changed, with Tavily as a fallback on failure.
7. **#75** — One last cleanup. Forcing Tavily whenever a query had a date filter was another form of content-based routing. Out it went. Only a real failure triggers a fallback.

When my routing rules get more and more specific, I’m usually headed in the wrong direction. Now the tool interface stays the same, I can swap the backend, and I only fall back on failure.

Another DeepSeek quirk caught me more than once. The API docs list `tool_choice` as a supported parameter, but in thinking mode, setting it to `required` or naming a specific tool gets you a 400 ([other projects ran into it too](https://github.com/deepseek-ai/DeepSeek-V3/issues/1376)). Since 3.5.1, Yuki leaves `tool_choice` out of every DeepSeek request. If a turn has to call a tool or mustn’t call any tools, we enforce that locally at execution time.

## 4. Letting Yuki see for herself

- **1.4** — Two models for vision. DeepSeek couldn’t take images yet, so a Qwen vision model described each one in text and DeepSeek answered from the description. I also isolated potential prompt injections in images.
- **1.4.2 → 1.7** — A library of descriptions for QQ stickers grew into a whole sticker system with SHA-256 deduplication, categories, lifecycle management, and automatic adoption of new stickers.
- **1.8** — Fully local speech synthesis with Genie-TTS, eventually in both Chinese and Japanese.
- **#64** — V4.1 on September 10 gave the main DeepSeek model native image input. I could send images from the current message and anything it quoted straight to the main agent, skipping Qwen’s description. For video, FFmpeg samples one frame every five seconds by default, up to 16 frames, with a video length limit of 600 seconds. I tested it with a synthetic video that turned from red to blue. The model described the change correctly.
- **#65** — Attachments, including PDF, DOCX, XLSX, and various text formats. Parsing runs in a disposable subprocess with a timeout, a memory limit, and protection against zip bombs. This also fixed a real blind spot. QQ sometimes reported an MP4 as a `file` instead of a `video`, so Yuki had never seen those videos at all.
- **#66** — Qwen transcribes voice messages. The transcripts go into chat history, search, and summaries.
- **#143** — Chat images, videos, and files are indexed by internal event and attachment number. We cache the original bytes for 24 hours so Yuki can go back for another look.

The separate vision model is still around. It classifies stickers in the background.

## 5. Memory, reflection, and dreams

Memory has the most code in Yuki. It’s also the part I find hardest to evaluate.

I read quite a few papers on memory before I started. By then everyone seemed to be working on agent memory, and there were already a few well-established approaches I could build on. I didn’t end up using much of what I read directly. At least I came away understanding memory a little better.

**Rewriting memory in two days for 3.0.** From July 31 to August 1, I shipped six versions of 3.0, from alpha 1 through the stable release. I deliberately left embeddings out of alpha 1 and focused on keeping facts tied to the right people and retrieving them by lexical search. Beta 1 added hybrid RAG with Qwen embeddings. Beta 2 added conflict handling. If a new fact contradicted an old one, we kept both and linked them in both directions. Finally, I added a way to control how the ledger was rebuilt.

**One way to write.** I closed my first attempt (#5), reworked it, and merged it as #6. Every write goes through the same `MemoryMutationService`, including automatic extraction, corrections by the main agent, commands, admin actions, and plugins. Every change has a receipt and a version history. When Yuki says “I’ll remember that,” there has to be an actual write to back it up.

**Yuki’s own memories.** Version 3.2 added the `SELF` scope. Yuki’s experiences, preferences, boundaries, and commitments live separately from her memories of other people.

**Giving judgment back to the model.** In 3.4.6 I removed the Chinese regexes that tried to infer meaning in the memory system. The model decides who a statement is about, what the speaker meant, and whether it’s worth keeping long-term. The backend handles evidence, permissions, scope, and transaction boundaries. A month later I did the same thing in #95. A regex meant to catch vague times in automation requests had flagged “eleven tonight” as vague, blocking the creation of a task even when the structured timestamp was correct.

**Reflection and Dream.** Reflection turns long conversations into accounts of events from Yuki’s point of view. As those experiences piled up and started to overlap, I added Dream in 3.5.0 to merge, split, and rewrite old memories in the background. I ran it on a backup matching production. Across 65 facts, the number of direct evidence records went from 2,862 to 520. Dream turned 22 long accounts into 17 more focused memories, down from 7,787 characters to 3,205. One cluster failed. The originals were intact and I could retry it.

**An adaptive lifecycle in 3.5.1.** A memory’s activity score decays with time. That affects ranking only. **Facts never silently expire or get deleted through decay.** I moved the job of figuring out whether a particular memory actually helped into a background task that can yield to other work. Replies no longer have to wait for it.

**An honest release in 3.8.2.** I devoted this release to making memory and fact-checking more reliable. The PR’s “Known limitations” section ran longer than its feature list. We’d completed 113 of 144 real-world checks. Reflection could still turn old replies into overly confident accounts of what happened. **A valid citation doesn’t mean the interpretation is right.** We hadn’t hit 90% precision or 80% recall, so I couldn’t claim either. After deployment I followed up with #63. Automatic recall was too conservative before the embeddings were calibrated, so I let it surface at most one clearly labeled lexical match.

**Tuning with real data.** For #135 I looked at the previous seven days in production. Of 1,132 memory prefetches, 1,001 inserted at least one memory into context, but Yuki actively looked up memories about people only 23 times. Of 48 calls to `search_chat_history`, 11 failed, 10 because the result was too large. I raised the tool result budget from 8,000 to 24,000 characters. If a result is still too long, we return the first few entries in full and flag the truncation.

## 6. Identity, from QQ numbers to internal event IDs

In 1.0 it seemed natural to use a QQ number as a person’s global identity. Even Yuki herself was a QQ number, connected to QQ through NapCat.

NapCat kept disconnecting. Every time it did, I wondered why Yuki’s memories, relationships, and personality had to be tied to an account that could go offline at any moment. I’d wanted to separate identity from QQ numbers ever since those early outages. I just hadn’t committed to doing it.

On August 23 the account got banned for seven days. That settled it.

**3.8.0 (#52).** Starting August 25, I switched to a canonical identity model built around Person, Space, and Presence. **One database holds one permanent Yuki.** Relationships, memories, preferences, and automations stay with her whichever account she uses. I also added SnowLuma as a fully supported gateway alongside NapCat. If one goes down, the other is still there. The same Yuki can even be present on several QQ accounts at once. I started with shadow data, moved to dual writes, audited a dry run of the backfill, switched over, and only then removed the old path. That PR was +14,605 / −138,349 lines. Most of the deletions were transitional code and tests.

A few loose ends took longer to tie up.

- **#61** — After an account switch, a group’s route was paused. Even `/ai on` got blocked before command parsing. I had to give a standalone `/ai on` its own recovery path with full identity verification.
- **#80** — Internal tasks, source verification, and permission checks still used QQ message IDs. After an account switch, looking those IDs up in the ledger could lead back to the wrong source. Once an incoming event is recorded, we now pass its **internal event ID** all the way through.
- **#126** — `get_chat_history_around` now requires an internal `event_id` too. I deleted the branch that looked up platform IDs.
- **3.8.4** — I wrote `chat_events.id` into the development contract as the sole authoritative identity of a recorded event.

Platform IDs now come into play only when interacting with QQ itself, for quotes, recalls, and delivery receipts.

I also had the future in mind. With identity independent of the platform, QQ is just one place Yuki can be present. I want her to be able to move across platforms. Next up is a Telegram adapter.

## 7. From chatting to getting things done

**Automation.** In 1.5, automations used a strict DSL with five kinds of triggers, sequential steps, and no Python or shell execution. In 3.4.0 a scheduled job became an agent free to act within its creator’s actual permissions. But chat and automation still had separate tool backends. They only began sharing an executor in #107. Until then, the same tool name could mean different parameters, permissions, and effects in chat and in a scheduled job.

**A place to work.** One of September’s biggest PRs, #66, put every entry point on the same request path to the main agent. That included chat, spontaneous activity, plugin wake-ups, and automation. It also gave Yuki a persistent Linux workspace under gVisor with a 2 GiB home directory, a real PTY, background jobs, pip, and npm.

**Work.** In #68, a task became a persistent unit I called Work. We register it before starting it, so it can resume across bot restarts. If the user adds something partway through, the original loop picks it up at a safe point. In #73 I added persistent subagents. They share the parent’s budget of 120 model requests and 160 application calls. Only the parent can send messages on QQ, run automations, or write to long-term memory.

**Letting the agent decide when she’s done.** In #86 I cut a rule I’d once thought made perfect sense. A successful tool submission automatically ended the agent loop. In practice that meant Yuki couldn’t keep looking things up or doing other work after saving a memory. Even an ordinary application error would shut off further tools. Now the actual receipt goes back into the same loop and the agent decides what comes next.

**Speaking explicitly.** The last step was #108. I removed automatic forwarding of the final response, `report_progress`, and the old reply queue. If Yuki wants to speak, she has to call `send_message` herself. She can also return `NO_REPLY` to stay silent. That change turned up a funny bug later. In #146 we found that a SELF turn had sent a message that literally said `NO_REPLY`.

**SELF.** Before #116, Yuki could join a conversation on her own by borrowing the last speaker’s identity to start a chat turn. Now she starts a proper SELF Work under her own identity. **She can’t borrow a person’s or an admin’s permissions.** In #134 she gained the ability to schedule her own tasks and wait for a signal before resuming the original Work. That PR also added a line to the system prompt asking her not to try installing a headless browser herself. Our production host had 1.6 GiB of RAM.

## 8. When should Yuki speak up?

I’ve been working on this since 1.0. I’m still working on it.

### The threshold swings back and forth

- **1.0** — Collect messages for eight seconds. Ask the model to decide only if certain conditions hold.
- **1.5** — Pick candidate moments to join in, with confidence scores, cooldowns, and hourly limits.
- **1.6** — Let Planner choose `reply / wait / silent`.
- **1.7.1** — I wanted Yuki to feel like an active member of the group, so I loosened the defaults considerably. The threshold for how necessary a reply was went from **80 → 0**, the confidence threshold from 0.65 → 0.2, the wait from 8 seconds → 3.
- **3.6.0** — Planner was gone. Spontaneous participation used local scoring and defaulted to read-only access.
- **3.7.1** — The default threshold went back to **80**. In the words of the changelog, “At `0` she almost always jumps in.”

It took me three weeks to get from 80 to 0 and back to 80. No fixed threshold could tell me what had just happened in the group, how much Yuki had already said, or whether anyone had answered her last time.

### V6 turns participation into a dynamical system

I kept writing specs. V4, V5, V5.1. The part I couldn’t get past was meaning. I could write down equations for the state of a conversation, but how could I reliably tell the system “this person is inviting Yuki to speak” or “this topic is over”? I went looking for papers on models and semantics. In the end I implemented the purely mathematical part first.

Right around then, Jev came along. It could answer specific questions about what a passage of dialogue meant, and it was good at it. That was the piece I’d been missing. I rewrote the controller around Jev and shipped V6 on September 22 as a separate library, [Yuki Semantic Participation](https://github.com/YuanYeYouTao/Yuki-Semantic-Participation). Here’s how the work is divided.

- **Jev** answers a few concrete questions. Is this an invitation for Yuki to speak? Is someone picking up the previous thread? Are they bringing the discussion to a close? To keep calls down, the Host queues only potentially relevant messages for observation, giving priority to mentions of Yuki by name.
- The controller keeps track of continuous state variables. How involved is Yuki? How busy is the group? How much has she done lately? Did anyone respond when she spoke? It computes a rate for each kind of opportunity and uses continuous-time sampling to decide whether to propose one now.
- Yuki’s runtime (the Host) checks the source, group authorization, permissions, and whether other Work is occupying the slot before accepting. Even then, the main agent can still choose `NO_REPLY`.

I made one distinction explicit in the V6 spec. **If a Jev call fails, we’ve lost an observation. We’ve learned nothing about whether the other person wants to talk.** Missing information can’t count as evidence that a conversation has ended. We can’t fill it in with a high default score either.

### A week of tuning

In the week after integration into the main branch, we merged 12 PRs in the separate library. We kept coming back to the same question. Was Yuki too chatty or too quiet?

- **SP #3** — I took out the random gate for invitations. If someone has explicitly asked Yuki to join them, why roll the dice?
- **SP #4 / #5** — We switched to a continuous model of opportunities and tuned the parameters. Across two synthetic 30-day traces, the number of opportunities to speak without any specific prompt rose from 118 to 1,007. The longest gap from the last human message to such an opportunity grew from about 32 minutes to 5 hours 52 minutes. Across 41 quiet spells lasting over six hours, the count stayed at zero.
- **#137** — Looking at the previous 24 hours in production, I found 33 unprompted turns in which Yuki hadn’t spoken. In 31 of them she’d explicitly returned `NO_REPLY`. The prompt kept asking if it was “worth participating” and reminding her she could stay quiet. I rewrote it to **start by looking for something Yuki herself wanted to say or do**, and stay silent only if she really couldn’t find a natural opening.
- **SP #8 / #141** — We added social feedback. When nobody responds to something Yuki says in public, she’s less likely to speak up again on her own.
- **#144** — I raised the opportunity rate in the long tail to about 4.3 times its previous value and made the parameters reloadable at runtime.
- **#150** — We now use human activity over the last 48 hours to estimate how busy a group usually is.
- **#151** — I fixed a bug that locked up the controller and sent it back to the old mode when Jev failed. I also loosened the settings for unprompted activity again.

### What the equations look like

The whole thing is a feedback loop. A group message comes in. Jev observes it. The controller updates its state and decides whether to propose an opening. If the Host accepts, the main agent acts. What happens next, including how people respond, feeds back into the controller.

<figure class="diagram"><svg viewBox="0 0 680 300" role="img" aria-label="The Host records group messages. Jev observes selected messages, and the controller proposes an opportunity. If the Host accepts, the main agent acts. Delivery receipts and human responses feed back into the controller."><defs><marker id="a1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="head" d="M0,0 L10,5 L0,10 z"/></marker><marker id="b1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="head acc" d="M0,0 L10,5 L0,10 z"/></marker></defs><rect class="box" x="8" y="24" width="112" height="60" rx="10"/><text x="64" y="50.0" text-anchor="middle">Group chat</text><text x="64" y="67.0" text-anchor="middle" class="m">Human event</text><rect class="box" x="148" y="24" width="132" height="60" rx="10"/><text x="214" y="50.0" text-anchor="middle">Host</text><text x="214" y="67.0" text-anchor="middle" class="m">Log · auth · queue</text><rect class="box" x="308" y="24" width="152" height="60" rx="10"/><text x="384" y="50.0" text-anchor="middle">Jev</text><text x="384" y="67.0" text-anchor="middle" class="m">Selected messages</text><rect class="box hl" x="488" y="24" width="184" height="60" rx="10"/><text x="580" y="50.0" text-anchor="middle">Controller</text><text x="580" y="67.0" text-anchor="middle" class="m">State b · rate λ</text><rect class="box" x="488" y="176" width="184" height="60" rx="10"/><text x="580" y="202.0" text-anchor="middle">Host accepts</text><text x="580" y="219.0" text-anchor="middle" class="m">Source · rights · Work</text><rect class="box" x="248" y="176" width="212" height="60" rx="10"/><text x="354" y="202.0" text-anchor="middle">Main agent</text><text x="354" y="219.0" text-anchor="middle" class="m">Act / send_message / NO_REPLY</text><rect class="box" x="8" y="176" width="212" height="60" rx="10"/><text x="114" y="202.0" text-anchor="middle">Delivery receipt</text><text x="114" y="219.0" text-anchor="middle" class="m">Human response</text><path class="ln" d="M120,54 L146,54" marker-end="url(#a1)"/><path class="ln" d="M280,54 L306,54" marker-end="url(#a1)"/><path class="ln" d="M460,54 L486,54" marker-end="url(#a1)"/><path class="ln" d="M580,84 L580,174" marker-end="url(#a1)"/><text x="590" y="134" text-anchor="start" class="m">proposal</text><path class="ln" d="M488,206 L462,206" marker-end="url(#a1)"/><path class="ln" d="M248,206 L222,206" marker-end="url(#a1)"/><path class="ln" d="M114,176 L114,130 L214,130 L214,86" marker-end="url(#a1)"/><text x="124" y="152" text-anchor="start" class="m">Jev checks for a reply</text><path class="fb" d="M114,236 L114,276 L650,276 L650,86" marker-end="url(#b1)"/><text x="382" y="268" text-anchor="middle" class="m">Feedback from Work W, NO_REPLY n, unanswered messages E, and responses R</text></svg><figcaption>Figure 1. The feedback loop. The controller proposes an opportunity. The Host decides whether to accept it. Even then, the main agent can choose to stay quiet. The dashed line carries feedback.</figcaption></figure>

**Participation state.** Each exchange has a vector of weights $b=(b_O,b_H,b_Y,b_E,b_C)$ that sum to 1.

<figure class="diagram"><svg viewBox="0 0 680 300" role="img" aria-label="An invitation takes O to H, and Yuki speaking takes O to Y. A follow-up takes H or Y to E. An explicit ending leads to C. With no fresh evidence, every state decays toward O."><defs><marker id="a2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="head" d="M0,0 L10,5 L0,10 z"/></marker><marker id="b2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="head acc" d="M0,0 L10,5 L0,10 z"/></marker></defs><rect class="box hl" x="30" y="125" width="110" height="50" rx="10"/><text x="85" y="146.0" text-anchor="middle">O</text><text x="85" y="163.0" text-anchor="middle" class="m">No new input</text><rect class="box" x="260" y="30" width="120" height="50" rx="10"/><text x="320" y="51.0" text-anchor="middle">H</text><text x="320" y="68.0" text-anchor="middle" class="m">Yuki addressed</text><rect class="box" x="260" y="220" width="120" height="50" rx="10"/><text x="320" y="241.0" text-anchor="middle">Y</text><text x="320" y="258.0" text-anchor="middle" class="m">Awaiting a reply</text><rect class="box" x="470" y="125" width="120" height="50" rx="10"/><text x="530" y="146.0" text-anchor="middle">E</text><text x="530" y="163.0" text-anchor="middle" class="m">In conversation</text><rect class="box" x="540" y="236" width="130" height="50" rx="10"/><text x="605" y="257.0" text-anchor="middle">C</text><text x="605" y="274.0" text-anchor="middle" class="m">Ended or stopped</text><path class="ln" d="M140,138 L258,66" marker-end="url(#a2)"/><text x="200" y="92" text-anchor="end" class="m">Jev sees an invite</text><path class="ln" d="M140,162 L258,236" marker-end="url(#a2)"/><text x="215" y="222" text-anchor="end" class="m">Yuki speaks</text><path class="ln" d="M380,66 L490,124" marker-end="url(#a2)"/><text x="440" y="84" text-anchor="start" class="m">Yuki replies</text><path class="ln" d="M380,234 L490,176" marker-end="url(#a2)"/><text x="440" y="226" text-anchor="start" class="m">Someone replies</text><path class="ln" d="M560,175 L590,234" marker-end="url(#a2)"/><text x="598" y="206" text-anchor="start" class="m">Explicit end</text><path class="dc" d="M258,44 Q90,30 80,123" marker-end="url(#a2)"/><path class="dc" d="M258,256 Q90,270 80,177" marker-end="url(#a2)"/><path class="dc" d="M468,150 L142,150" marker-end="url(#a2)"/><text x="305" y="143" text-anchor="middle" class="m">No new evidence → back to O</text></svg><figcaption>Figure 2. Participation states. Solid lines show transitions due to observations or actions. The dashed line shows decay over time. Each state other than O returns to O with its own time constant. Only an observed ending leads to C. Silence alone doesn’t end a conversation.</figcaption></figure>

With no new observations, a linear system drives the state back toward $O$.

$$
\dot b = Qb,\qquad b(t+\Delta)=e^{Q\Delta}\,b(t)
$$

When Jev makes an observation, we blend it in through a transition kernel.

$$
b^{+}=\Big[(1-\omega)I+\omega\sum_a q_e(a)\,K_a\Big]\,b^{-}
$$

Here $q_e(a)$ is Jev’s probability distribution over conversational acts $a$ (inviting, continuing, addressing the group, closing a discussion, and so on). $K_a$ is the corresponding transition matrix, and $\omega$ measures how complete the observation is.

**Initiative.** When nobody has invited Yuki to speak, the first thing we look at is her inclination to do so, $z$.

$$
z = 0.2 + 0.8d - 0.5q - 0.3f - 0.8n - 1.8W_f - 0.25W_s - 0.55E + 0.5R
$$

<figure class="diagram"><svg viewBox="0 0 680 310" role="img" aria-label="Contributions to initiative z. Desire to participate adds 0.8 and responses add 0.5. Coefficients are −1.8 for fast Work pulses, −0.8 for silence, −0.55 for unanswered messages, −0.5 for group activity, −0.3 for recent computation, and −0.25 for slow Work pulses."><text x="480" y="16" text-anchor="middle" class="m">Coefficient in z</text><line class="grid" x1="330" y1="26" x2="330" y2="272"/><text x="330" y="292" text-anchor="middle" class="m">−1.5</text><line class="grid" x1="380" y1="26" x2="380" y2="272"/><text x="380" y="292" text-anchor="middle" class="m">−1</text><line class="grid" x1="430" y1="26" x2="430" y2="272"/><text x="430" y="292" text-anchor="middle" class="m">−0.5</text><line class="grid" x1="480" y1="26" x2="480" y2="272"/><text x="480" y="292" text-anchor="middle" class="m">0</text><line class="grid" x1="530" y1="26" x2="530" y2="272"/><text x="530" y="292" text-anchor="middle" class="m">+0.5</text><text x="250" y="46.5" text-anchor="end">Desire to join in (SELF) d</text><rect class="pos" x="480" y="34" width="80" height="17" rx="3"><title>Desire to join in (SELF) d +0.8</title></rect><text x="566" y="46.5" text-anchor="start" class="m">+0.8</text><text x="250" y="76.5" text-anchor="end">Responses R</text><rect class="pos" x="480" y="64" width="50" height="17" rx="3"><title>Responses R +0.5</title></rect><text x="536" y="76.5" text-anchor="start" class="m">+0.5</text><text x="250" y="106.5" text-anchor="end">Recent Work W_f (30 min)</text><rect class="neg" x="300" y="94" width="180" height="17" rx="3"><title>Recent Work W_f (30 min) −1.8</title></rect><text x="294" y="106.5" text-anchor="end" class="m">−1.8</text><text x="250" y="136.5" text-anchor="end">Chose silence n</text><rect class="neg" x="400" y="124" width="80" height="17" rx="3"><title>Chose silence n −0.8</title></rect><text x="394" y="136.5" text-anchor="end" class="m">−0.8</text><text x="250" y="166.5" text-anchor="end">No response E</text><rect class="neg" x="425" y="154" width="55" height="17" rx="3"><title>No response E −0.55</title></rect><text x="419" y="166.5" text-anchor="end" class="m">−0.55</text><text x="250" y="196.5" text-anchor="end">Busy group q</text><rect class="neg" x="430" y="184" width="50" height="17" rx="3"><title>Busy group q −0.5</title></rect><text x="424" y="196.5" text-anchor="end" class="m">−0.5</text><text x="250" y="226.5" text-anchor="end">Recent computation f</text><rect class="neg" x="450" y="214" width="30" height="17" rx="3"><title>Recent computation f −0.3</title></rect><text x="444" y="226.5" text-anchor="end" class="m">−0.3</text><text x="250" y="256.5" text-anchor="end">Work in the past few hours W_s</text><rect class="neg" x="455" y="244" width="25" height="17" rx="3"><title>Work in the past few hours W_s −0.25</title></rect><text x="449" y="256.5" text-anchor="end" class="m">−0.25</text><line class="ln" x1="480" y1="26" x2="480" y2="272"/></svg><figcaption>Figure 3. Feedback terms for initiative z, starting at +0.2. Green encourages Yuki to take the initiative, orange nudges her to hold back. Having just done something carries the most weight. It keeps her from immediately finding herself another job, and another.</figcaption></figure>

These feedback terms are traces that fade over time. Each time Yuki actually starts a Work on her own, it leaves a single pulse, however many messages she ends up sending.

$$
W_f(t)=\sum_{\text{work}} e^{-(t-t_w)/1800},\qquad W_s(t)=\sum_{\text{work}} e^{-(t-t_w)/21600}
$$

When Yuki says something in public and nobody picks it up, $E$ rises gradually, then fades on a timescale of half a day. Jev judges whether later messages from people continue the exchange, acknowledge it, or ask her to stop. Those observations accumulate in $R$.

$$
E(t)=\sum_{\text{public}}(1-\rho_w)\big(1-e^{-(t-t_p)/1200}\big)\,e^{-(t-t_p)/43200}
$$

$$
R(t)=\tanh\Big(\sum_{\text{obs}} r_o\,e^{-(t-t_o)/21600}\Big)
$$

**Group activity and lulls.** Opportunities with no specific trigger get two more factors. $A$ measures human activity in the group over the last 48 hours. $G$ captures the feeling that the room has just gone quiet.

$$
H(t)=\sum_{\text{human}} e^{-(t-t_i)/172800},\qquad A(t)=\frac{H(t)}{H(t)+80}
$$

$$
G(s)=\big(1-e^{-s/600}\big)\,e^{-s/64800},\qquad s=t-t_{\text{last human}}
$$

That gives us the rate of opportunities, and the probability that one arises over an interval $\Delta t$.

$$
\lambda_{\text{intrinsic}}=\frac{A(t)\,G(s)\,\sigma(z)}{600},\qquad P(\text{opportunity}\mid\Delta t)=1-e^{-\lambda_{\text{total}}\,\Delta t}
$$

$\lambda_{\text{total}}$ also includes opportunities with a specific source, such as topics identified by Jev, memories, or contacts. Each has its own nonnegative rate, and they all compete in the same turn.

<figure class="diagram"><svg viewBox="0 0 560 236" role="img" aria-label="In a busy group, the unprompted opportunity factor reaches 0.79 after about 45 minutes of silence, then 0.58 at 6 hours, 0.20 at 24 hours, and 0.05 at 48 hours. For a typical group these values are 0.47, 0.34, 0.10, and 0.02."><line class="grid" x1="48" y1="192.0" x2="540" y2="192.0"/><text x="40" y="196.0" text-anchor="end" class="m">0</text><line class="grid" x1="48" y1="150.5" x2="540" y2="150.5"/><text x="40" y="154.5" text-anchor="end" class="m">0.25</text><line class="grid" x1="48" y1="109.0" x2="540" y2="109.0"/><text x="40" y="113.0" text-anchor="end" class="m">0.5</text><line class="grid" x1="48" y1="67.5" x2="540" y2="67.5"/><text x="40" y="71.5" text-anchor="end" class="m">0.75</text><line class="grid" x1="48" y1="26.0" x2="540" y2="26.0"/><text x="40" y="30.0" text-anchor="end" class="m">1</text><text x="48.0" y="210" text-anchor="middle" class="m">0h</text><text x="109.5" y="210" text-anchor="middle" class="m">6h</text><text x="171.0" y="210" text-anchor="middle" class="m">12h</text><text x="294.0" y="210" text-anchor="middle" class="m">24h</text><text x="417.0" y="210" text-anchor="middle" class="m">36h</text><text x="540.0" y="210" text-anchor="middle" class="m">48h</text><text x="294" y="232" text-anchor="middle" class="m">Time since the last human message</text><polyline class="sb" points="48.0,192.0 48.5,156.3 49.0,130.0 49.5,110.6 50.0,96.5 50.6,86.1 51.1,78.6 51.6,73.1 52.1,69.2 52.6,66.3 53.1,64.4 53.6,63.0 54.1,62.1 54.7,61.6 55.2,61.3 55.7,61.1 56.2,61.1 56.7,61.2 57.2,61.4 57.7,61.7 58.2,61.9 58.2,61.9 63.4,65.4 68.5,69.1 73.6,72.7 78.8,76.1 83.9,79.5 89.0,82.8 94.1,86.0 99.2,89.1 104.4,92.1 109.5,95.0 114.6,97.9 119.8,100.6 124.9,103.3 130.0,105.9 135.1,108.4 140.2,110.9 145.4,113.3 150.5,115.6 155.6,117.8 160.8,120.0 165.9,122.1 171.0,124.2 176.1,126.2 181.2,128.1 186.4,130.0 191.5,131.8 196.6,133.6 201.8,135.3 206.9,137.0 212.0,138.6 217.1,140.2 222.2,141.8 227.4,143.3 232.5,144.7 237.6,146.1 242.8,147.5 247.9,148.8 253.0,150.1 258.1,151.3 263.2,152.5 268.4,153.7 273.5,154.9 278.6,156.0 283.8,157.0 288.9,158.1 294.0,159.1 299.1,160.1 304.2,161.0 309.4,162.0 314.5,162.9 319.6,163.7 324.8,164.6 329.9,165.4 335.0,166.2 340.1,167.0 345.2,167.7 350.4,168.5 355.5,169.2 360.6,169.9 365.8,170.5 370.9,171.2 376.0,171.8 381.1,172.4 386.2,173.0 391.4,173.6 396.5,174.1 401.6,174.7 406.8,175.2 411.9,175.7 417.0,176.2 422.1,176.7 427.2,177.2 432.4,177.6 437.5,178.1 442.6,178.5 447.8,178.9 452.9,179.3 458.0,179.7 463.1,180.1 468.2,180.4 473.4,180.8 478.5,181.1 483.6,181.5 488.8,181.8 493.9,182.1 499.0,182.4 504.1,182.7 509.2,183.0 514.4,183.3 519.5,183.5 524.6,183.8 529.8,184.0 534.9,184.3 540.0,184.5"/><polyline class="sa" points="48.0,192.0 48.5,170.6 49.0,154.8 49.5,143.2 50.0,134.8 50.6,128.6 51.1,124.1 51.6,120.8 52.1,118.5 52.6,116.8 53.1,115.7 53.6,114.9 54.1,114.4 54.7,114.1 55.2,113.9 55.7,113.9 56.2,113.9 56.7,114.0 57.2,114.1 57.7,114.3 58.2,114.5 58.2,114.5 63.4,116.8 68.5,119.3 73.6,121.6 78.8,123.9 83.9,126.2 89.0,128.3 94.1,130.4 99.2,132.4 104.4,134.4 109.5,136.2 114.6,138.1 119.8,139.8 124.9,141.5 130.0,143.2 135.1,144.8 140.2,146.4 145.4,147.9 150.5,149.3 155.6,150.7 160.8,152.1 165.9,153.4 171.0,154.7 176.1,155.9 181.2,157.1 186.4,158.3 191.5,159.4 196.6,160.5 201.8,161.5 206.9,162.5 212.0,163.5 217.1,164.5 222.2,165.4 227.4,166.3 232.5,167.1 237.6,168.0 242.8,168.8 247.9,169.5 253.0,170.3 258.1,171.0 263.2,171.7 268.4,172.4 273.5,173.1 278.6,173.7 283.8,174.3 288.9,174.9 294.0,175.5 299.1,176.0 304.2,176.6 309.4,177.1 314.5,177.6 319.6,178.1 324.8,178.6 329.9,179.0 335.0,179.5 340.1,179.9 345.2,180.3 350.4,180.7 355.5,181.1 360.6,181.4 365.8,181.8 370.9,182.1 376.0,182.5 381.1,182.8 386.2,183.1 391.4,183.4 396.5,183.7 401.6,184.0 406.8,184.3 411.9,184.5 417.0,184.8 422.1,185.0 427.2,185.3 432.4,185.5 437.5,185.7 442.6,185.9 447.8,186.2 452.9,186.4 458.0,186.6 463.1,186.7 468.2,186.9 473.4,187.1 478.5,187.3 483.6,187.4 488.8,187.6 493.9,187.7 499.0,187.9 504.1,188.0 509.2,188.2 514.4,188.3 519.5,188.4 524.6,188.6 529.8,188.7 534.9,188.8 540.0,188.9"/><circle class="dot-b" cx="55.7" cy="61.1" r="4"><title>Busy group, 45 minutes of silence, 0.79</title></circle><circle class="dot-b" cx="109.5" cy="95.0" r="4"><title>Busy group, 6 hours of silence, 0.58</title></circle><circle class="dot-b" cx="294.0" cy="159.1" r="4"><title>Busy group, 24 hours of silence, 0.20</title></circle><circle class="dot-a" cx="55.7" cy="113.9" r="4"><title>Typical group, 45 minutes of silence, 0.47</title></circle><circle class="dot-a" cx="109.5" cy="136.2" r="4"><title>Typical group, 6 hours of silence, 0.34</title></circle><circle class="dot-a" cx="294.0" cy="175.5" r="4"><title>Typical group, 24 hours of silence, 0.10</title></circle><text x="79" y="64">Busy group H₀ = 400</text><text x="63" y="175">Typical group H₀ = 80</text><rect class="neg" x="400" y="8" width="14" height="4" rx="1"/><text x="418" y="14" text-anchor="start" class="m">Busy</text><rect class="pos" x="476" y="8" width="14" height="4" rx="1"/><text x="494" y="14" text-anchor="start" class="m">Typical</text></svg><figcaption>Figure 4. The factor A(t)·G(s) for unprompted opportunities after a group falls quiet. It peaks about 45 minutes into a lull and then falls as the silence lengthens and activity fades. For a group where nobody has ever spoken, the line stays at zero.</figcaption></figure>

| Time since the last message | Busy group (H₀ = 400) | Typical group (H₀ = 80) |
| --- | --- | --- |
| 45 minutes | 0.79 | 0.47 |
| 6 hours | 0.58 | 0.34 |
| 24 hours | 0.20 | 0.10 |
| 48 hours | 0.05 | 0.02 |

That’s the shape I wanted. When a busy group falls quiet, Yuki gets a natural opening to say something. As the silence stretches on, the chances dwindle. In a group where nobody has ever spoken, $H=0$, so the rate is zero. There’s no hard rule anywhere in the model about waiting a certain number of hours or speaking at most so many times a day.

I should be equally clear about the limits. Semantic participation is currently **off by default**. Every replay used synthetic traces. They tell us how the mechanism behaves. How it feels to share a real group chat with Yuki is still an open question.

## How I keep this maintainable on my own

**Releases.** In 3.5.2 I started publishing immutable, versioned images to GHCR. In 3.5.3 I added a guided installer (`qq-ai-bot-cli setup`). I spent nearly all of PRs #25–#30 that day fixing the release process itself. NoneBot tried to parse comma-separated `SUPERUSERS` as JSON. Genie-TTS checked model paths at import time. On Windows, UID 10001 couldn’t read mounted files created by root. The release process needs tests too.

**Deployment.** Almost every PR ends with deployment notes. Build a linux/amd64 image locally and transfer it to the server. Replace only the bot container. Leave the QQ gateways (NapCat and SnowLuma) running so they stay logged in. Take a consistent backup first. To roll back, switch to the old image, but **never overwrite new messages with an old database**.

**Test counts.** We had 36 tests when #1 merged. At the end of 3.8.0, I took out the tests for the transition period, bringing the count down to 655. Then I set a cap of 800 to make myself think before adding another. I gradually relaxed it and removed it in #127. CI ran 1,427 tests on #156.

**Real incidents.** The later PRs often open with a production incident. On September 23 at 23:17, a SnowLuma login probe timed out, dropping the connection and suspending a Work (#131). On September 25 at 03:54, an image made it into the ledger, but the connection dropped before the @mention immediately after it could be recorded. The mention never became an internal event (#146). On September 26, a quick reconnect left a stale connection handle behind. `/healthz` said we were connected while every single message was being dropped (#149). Each incident became a regression test.

**How I work.** For larger changes, I write a spec laying out the contract and acceptance criteria before handing it to a coding agent. There are now twenty-odd specs under `docs/architecture`. For the September 22 fixes, I opened an integration branch in #124 to bring nine pending PRs together and resolve conflicts. I reviewed them individually and tested them together. I’ve also started giving **what I did, what I left out, and what I still haven’t proved** separate sections in each PR description.

## Since 3.8.4

- **#152** — Alongside DeepSeek, Yuki now speaks Claude Messages and Gemini’s native protocol directly, with presets for over a dozen providers including OpenAI, Qwen, Kimi, and GLM. They all share one contract for execution, budgets, and permissions.
- **#153** — The Control Plane lays the groundwork for the WebUI. Every administrative action has a receipt. An action with an unknown outcome won’t be retried automatically, and there’s no “force success” button.
- **#154** — I traced actual calls and cut legacy code that nothing used anymore, a net reduction of 1,049 lines.
- **#155** — Persistent execution traces. Eventually the WebUI will let you inspect the requests actually sent, the reasoning available to read, and the tool results for each turn.
- **#156** — A draft WebUI styled like a paper planner, built with React and TypeScript. I’m still putting it together one feature area at a time.
- **Next up** — A Telegram adapter. We separated identity from QQ in 3.8.0. This will be Yuki’s first step outside QQ.

## One last thing

Thank you to Xiaoyou and Hilbert-beinghappy for contributing code (the Kunkun game plugin came from Hilbert-beinghappy). And thank you to everyone Yuki has ever interrupted in a group chat, and everyone who waited ages for her to say something.

If you’re curious, come take a look on [GitHub](https://github.com/YuanYeYouTao/Yuki), open an issue, or leave a star.
