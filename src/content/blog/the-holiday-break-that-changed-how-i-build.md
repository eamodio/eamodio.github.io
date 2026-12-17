---
title: 'The holiday break that changed how I build'
description: 'Pulling nine years of GitLens infrastructure into shared packages, rebuilding the Commit Graph twice, and why taste and architecture still decide what ships.'
pubDate: 2026-09-06
tags: ['agents', 'architecture', 'gitlens', 'kepler']
author: 'Eric Amodio'
draft: false
---

“Our job is not to write code.” I said that on a DockerCon stage in 2023. Over the 2025 holiday break, it stopped being a metaphor.

As we started prototyping what became Kepler, I didn’t want to rebuild nine years of hardened GitLens infrastructure from scratch. Instead, I pulled it into shared packages both could use: fixing lurking bugs, tightening contracts and error handling, improving performance, and expanding the API for a new host. Years earlier, I reworked GitLens’ internals to support remote repositories and run on the web in vscode.dev and github.dev. That took many months. With several agents running on different parts at once and reviewing each other’s work, I finished the extraction in a couple of weeks while juggling other work. It still took real hand-holding on the architecture, and that’s the part that hasn’t gotten cheaper.

Then I did it again with the Commit Graph. Soon after I joined GitKraken, extracting GitKraken Desktop’s graph into a shared React component for GitLens had been a massive, months-long effort. This time, my first React prototype beat the legacy graph in a couple of days. I still rebuilt it a second time to avoid pulling React and its bridging overhead into a web-component codebase. The Lit web component that replaced it cut memory by ~80%, made rendering and updates significantly faster and smoother, and unlocked features we’d wanted for years. It ships in GitLens and Kepler today. Starting over only cost a few more days of tokens.

That break was the turning point. Through early 2026, agents were writing nearly all the code while I handled the planning, architecture, and diff reviews. By fall 2026, with agents writing and reviewing each other’s work against tight boundaries and tests, I rarely look at the code directly. Spending my time on design, architecture, and the experience unlocked a whole new pace of shipping.

The scarce things turned out to be the ones I’d always cared most about: the ideas worth building, the taste to iterate until they feel right, and the architecture that lets you move fast and swap pieces out without breaking everything else. It’s the same job it was when Bettasoft was a one-person company selling an Outlook add-in: getting ideas into people’s hands.

Even before agents, I worked across multiple worktrees at once, holding whole systems, connections, and flows in my head while jumping between threads. With parallel agents behind that, turning those systems into working software and evolving them in real time feels like a superpower.
