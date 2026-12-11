# AquaResilience demo front end

A single-page, interactive front end for
[AquaResilience](https://github.com/Terence-Sseremba/aqua-resilience), a
community-driven water resilience platform. It was built quickly for a
presentation of the idea.

- `index.html` is the assessment page: plain HTML, CSS and JavaScript, with
  no build step, dependencies or network requests.
- `chatbot.js` and `chatbot.css` add a simulated guide chat. Its answers are
  scripted and matched by rules in the page, so it needs no AI service and
  sends nothing anywhere. The panel is labelled as simulated.
- The figures shown are illustrative, not a real community. The readiness
  calculation follows the assessment rules in the upstream project's README.
- Preparedness actions are suggested locally and are not saved anywhere.

## Run it

Open `index.html` in a browser, or serve the folder with any static file host.

## Deploy

Any static host works. Vercel serves the folder as a static site, so it needs
no build command or framework preset.

## Tests

`tests/chatbot.test.js` covers the guide's answers. Run it with `bun test` or
`node --test`; the site itself does not depend on either.

## Credit

The idea and the original project come from
[Terence-Sseremba/aqua-resilience](https://github.com/Terence-Sseremba/aqua-resilience),
which is MIT-licensed. This repo holds only a demo front end. Its brand mark,
palette and copy are adapted from that project.
