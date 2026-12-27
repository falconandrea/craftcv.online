# Changelog

User-visible changes, grouped by the date a pull request was merged into `main` (UTC). There are no version numbers yet.

Some work reached `main` without a pull request and is not listed. That includes the first version of the deterministic ATS rules and of the AI grounding checks, both committed in July 2026.

## 2026-12-27

- AI Optimize keeps the text of the jobs and projects you did not ask to change ([#35](https://github.com/falconandrea/craftcv.online/pull/35)).
- AI Optimize retries once when the answer is cut off, instead of asking for a smaller request ([#35](https://github.com/falconandrea/craftcv.online/pull/35)).

## 2026-12-26

- ATS checker: the 16 rule-based checks can run without the AI review, which stays available afterwards on the same file ([#33](https://github.com/falconandrea/craftcv.online/pull/33)).
- AI Optimize no longer moves dates between jobs or certifications when entries are added or reordered, and points out new and removed entries ([#33](https://github.com/falconandrea/craftcv.online/pull/33)).

## 2026-12-23

- The home page heading and introduction appear without a fade-in, and `llms.txt` has a links section ([#29](https://github.com/falconandrea/craftcv.online/pull/29)).
- "CraftCV — open-source CV builder" is the home and social preview title, and the footer links to the author ([#27](https://github.com/falconandrea/craftcv.online/pull/27)).
- On small screens the editor toolbar wraps and the section tabs stay visible while scrolling ([#27](https://github.com/falconandrea/craftcv.online/pull/27)).

## 2026-12-22

- ATS checker: fixed the frequent "AI evaluation unavailable" message ([#24](https://github.com/falconandrea/craftcv.online/pull/24)).
- PDF export embeds its font, so Latin Extended, Cyrillic and Greek names come out correctly ([#22](https://github.com/falconandrea/craftcv.online/pull/22)).
- ATS checker recognizes Italian verbs, metrics, headings and dates ([#22](https://github.com/falconandrea/craftcv.online/pull/22)).
- Accessibility: labels on icon buttons and higher text contrast ([#22](https://github.com/falconandrea/craftcv.online/pull/22)).

## 2026-12-11

- Importing over a non-empty draft asks for confirmation first ([#20](https://github.com/falconandrea/craftcv.online/pull/20)).
- Dashboard cards work with the keyboard and show focus ([#20](https://github.com/falconandrea/craftcv.online/pull/20)).
- The upload size limit is also enforced while the file is being received ([#20](https://github.com/falconandrea/craftcv.online/pull/20)).

## 2026-12-10

- PDF uploads whose declared size is too large are rejected before the server buffers them ([#19](https://github.com/falconandrea/craftcv.online/pull/19)).

## 2026-12-08

- AI Coach replies render basic Markdown ([#18](https://github.com/falconandrea/craftcv.online/pull/18)).
- Rate limiting, already on the ATS check, extends to AI Optimize and PDF import, and Optimize requests get size caps ([#17](https://github.com/falconandrea/craftcv.online/pull/17)).
- An AI proposal made before you edited the CV now requires a diff review ([#17](https://github.com/falconandrea/craftcv.online/pull/17)).

## 2026-10-16

- Added content-free product usage events to analytics ([#16](https://github.com/falconandrea/craftcv.online/pull/16)).

## 2026-10-12

- The CV language setting is easier to find and survives imports; the AI Coach is stricter about keeping CV facts ([#15](https://github.com/falconandrea/craftcv.online/pull/15)).

## 2026-10-07

- Updated the privacy contact email ([#14](https://github.com/falconandrea/craftcv.online/pull/14)).
- Added optional Anthropic support for AI Optimize ([#13](https://github.com/falconandrea/craftcv.online/pull/13)).
- AI proposals with grounding flags go through a diff review before they can be applied ([#12](https://github.com/falconandrea/craftcv.online/pull/12)).

## 2026-10-02

- Generate a short summary for an experience or project entry in the CV language, and review it before applying ([#10](https://github.com/falconandrea/craftcv.online/pull/10), [#11](https://github.com/falconandrea/craftcv.online/pull/11)).

## 2026-10-01

- PDF header with two rows of contacts, clickable links, phone and time zone ([#9](https://github.com/falconandrea/craftcv.online/pull/9)).
- The AI Coach gets more complete project context and handles whole-CV requests in more than one language ([#9](https://github.com/falconandrea/craftcv.online/pull/9)).

## 2026-08-11

- The ATS check page explains the tool, and the rule-based report still works when the AI is unavailable ([#7](https://github.com/falconandrea/craftcv.online/pull/7)).
- Corrected several ATS rules and made the keyword score match between the rules and the AI review ([#7](https://github.com/falconandrea/craftcv.online/pull/7)).

## 2026-07-21

- Pages can be requested as Markdown ([#4](https://github.com/falconandrea/craftcv.online/pull/4)).

## 2026-07-20

- Responses carry discovery links for AI agents ([#3](https://github.com/falconandrea/craftcv.online/pull/3)).

## 2026-04-02

- New ATS check page for an uploaded PDF ([#2](https://github.com/falconandrea/craftcv.online/pull/2)).
- Restyled notifications and fixed translation problems in the AI chat ([#2](https://github.com/falconandrea/craftcv.online/pull/2)).

## 2026-03-31

- New dashboard and editor layout ([#1](https://github.com/falconandrea/craftcv.online/pull/1)).
