---
title: You Took Everything. Now You’re Turning Off the Tap.
date: 2026-12-28
tags: opinion, ai, privacy, anthropic
label: AI-translated, author-reviewed
---

If I asked you to send me a list of the open ports on your computer so I could verify that it really was you reading this article, how long would it take you to close the tab?

I’d close it immediately. And yet, when I install a coding assistant, I can easily spend half an hour picking a model and thirty seconds deciding what data to let it access. That’s part of why the Claude Desktop story pissed me off.

## What Claude Desktop wanted to know

On December 27, Addy Osmani, who works on Claude Code, [publicly confirmed](https://x.com/addyosmani/status/2137276318526148657) that Anthropic had been running a test on some Claude Desktop accounts to detect account farms and people reselling access to the service. Anthropic has since disabled the test. In a [follow-up post](https://x.com/addyosmani/status/2137377593381032216), Osmani said he hadn’t been involved in the change and had pushed to have it switched off as soon as he learned about it.

[LiteLoaderCC’s technical analysis](https://github.com/LiteLoaderCC/claude-risk-control-report/blob/main/README.en.md) is worth reading. In an offline test on Windows, a component called *Umber Finch* produced a report with 136 fields. Among the things it could query were machine identifiers, usernames, antivirus status and open network ports.

That report tells us what the software could detect. On its own, it can’t tell us which data reached Anthropic’s servers from users’ computers. Osmani said the test didn’t read chats. As of December 28, [The Next Web reported](https://thenextweb.com/news/claude-desktop-hidden-device-check-umber-finch-anthropic) that questions about the scope of the test and how long Anthropic kept the data remained unanswered.

That’s where Osmani’s explanation falls short for me. I understand perfectly well why Anthropic wants to stop people from reselling accounts. What I’d like to know is why verifying my subscription should require the ability to see which ports I have open on my work machine. What kind of abuse does that information help identify? How long do you need it? Who gets to see it? Why did it take someone pulling the app apart for me to even know to ask?

## Where does China come in?

Two separate stories tend to get tangled up here. Checks for signs that a user was in China surfaced in an earlier incident involving Claude Code. It would be inaccurate to say Osmani claimed *Umber Finch* was designed to stop Chinese bots.

The fight over model copying is real, though. In a [report on distillation](https://www.anthropic.com/news/detecting-and-preventing-distillation-attacks), Anthropic accused three Chinese labs of generating more than 16 million exchanges with Claude through roughly 24,000 fraudulent accounts. According to Anthropic, the labs intended to use Claude’s responses to train competing models.

Let’s take Anthropic’s entire account at face value for a moment. What, exactly, does that change about my right to know what its software does on my computer?

## What an answer is worth

I keep thinking about a developer who spends a Saturday reproducing a bug, tracks down the cause and posts the fix. Ten lines of code and two paragraphs explaining why they work. The expensive part of that answer is the Saturday.

For years we’ve posted answers like that so someone else could have their Saturday back. I still think it’s one of the best things we’ve done as a community. It bothers me how easily that generosity gets taken as permission to do whatever anyone wants with our work.

Then a model produces the answer, someone collects those answers at scale to build a competing product, and suddenly we can all appreciate how much work went into each one, what it cost and how important it is to decide who gets to reuse it.

**I’d like to see that same consideration extended to the developer’s Saturday.**

Books give us a concrete example. In June 2025, in [*Bartz v. Anthropic*](https://www.copyright.gov/fair-use/summaries/Bartz-v-Anthropic-PBC-787-F-Supp-3d-1007-ND-Cal-2025.pdf), the federal court for the Northern District of California held that using copies of books to train the models qualified as fair use. Building Anthropic’s internal digital library with pirated copies fell outside that protection. I find that distinction useful. Telling me what you need a book for still leaves open the question of how you got it.

## We helped train these models too

We’ve handed these companies something they’d have a hard time finding on the web. When an assistant gets something wrong and I reply with a test case that exposes the mistake, I’ve given it a problem, a wrong solution and a way to recognize a correct one. I often pay a subscription for the privilege.

What happens to that material depends on the product and your settings. It’s worth reading what the companies themselves say.

- [Anthropic](https://privacy.claude.com/en/articles/12109829-how-do-i-change-my-model-improvement-privacy-settings) lets users on personal plans choose whether to allow their chats and coding sessions to be used to improve Claude.
- [OpenAI](https://help.openai.com/en/articles/5722486-how-your-data-is-used-to-improve-model-performance) may use content from its individual services to train models. You can opt out for future conversations. Business products and the API have a different default.
- [Meta](https://about.fb.com/news/2025/04/making-ai-work-harder-for-europeans/) announced plans to train its models in the EU on interactions with Meta AI and public content shared by adults, with an option to object.

These policies can’t tell me whether any particular prompt of mine ended up in a training run. Collecting device data is a separate issue. What connects the two for me is the question of who gets to set the terms of the exchange.

## Turning off the tap

I’m tired of watching big American tech companies present themselves as the solution to problems they helped create. They built part of their competitive advantage on the work millions of people around the world made available. Now that their advantage is under threat, they’re asking us to trust them to decide what kinds of checks are acceptable, too.

This is where the influence of industry lobbyists worries me. When a company argues that protecting its commercial advantage keeps us all safe, I’d like someone who stands to make no money from accepting that argument to weigh the evidence. I’d demand the same if the company were based in Beijing.

As a developer, I have a specific request. Before you switch on a check like this, publish a list of the information you want to collect. Explain why you need each item, what leaves my computer and when you delete it. If the check is a condition of using the service, tell me before I install it. Then I can decide whether your product is worth the full price you’re asking me to pay, subscription included.

We’ve been astonishingly casual about handing over access to our data. I include myself in that. Now we’re paying for it.

The next time an assistant saves me a Saturday, I’d like to remember to ask whose Saturday it was.

Happy coding, everyone.
