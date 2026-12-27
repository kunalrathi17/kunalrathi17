[![Kunal Rathi • Full-stack developer • Car 17](assets/kr17.svg)](https://kunalrathiportfolio.vercel.app/)

<p align="center">
  <a href="https://kunalrathiportfolio.vercel.app/"><img src="assets/portfolio.svg" width="25%" alt="Portfolio"></a><!--
  --><a href="https://www.linkedin.com/in/kunalrathi0143/"><img src="assets/linkedin.svg" width="25%" alt="LinkedIn"></a><!--
  --><a href="https://www.codechef.com/users/lostpointer04"><img src="assets/codechef.svg" width="25%" alt="CodeChef"></a><!--
  --><a href="mailto:kunalrathi0143@gmail.com"><img src="assets/email.svg" width="25%" alt="Email Kunal"></a>
</p>

I’m **Kunal**, a computer science student at **IIIT Nagpur**. I build web apps with **TypeScript, React and Supabase**. I also put ten playable circuits in my portfolio because scrolling felt too slow.

## The garage

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="https://pulsegrid-umber.vercel.app/"><img src="assets/pulsegrid.svg" width="100%" alt="PulseGrid"></a>
      <p>Residents can reopen a ticket if the repair didn’t happen. <strong>1st at IIIT Nagpur Demo Days.</strong></p>
      <a href="https://pulsegrid-umber.vercel.app/"><strong>Live</strong></a> · <a href="https://github.com/kunalrathi17/pulsegrid">Code</a>
    </td>
    <td width="50%" valign="top">
      <a href="https://campus-voice-phi.vercel.app/"><img src="assets/campusvoice.svg" width="100%" alt="CampusVoice"></a>
      <p>Gemini and pgvector group “Wi-Fi is down” and “Can’t get online” into one campus ticket.</p>
      <a href="https://campus-voice-phi.vercel.app/"><strong>Live</strong></a> · <a href="https://github.com/kunalrathi17/Campus-Voice">Code</a>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="https://github.com/kunalrathi17/LinkVault"><img src="assets/linkvault.svg" width="100%" alt="LinkVault"></a>
      <p>One HTML file for all your bookmarks. Search by tag, keep links local and export to JSON.</p>
      <a href="https://github.com/kunalrathi17/LinkVault/blob/main/LinkVault.html"><strong>File</strong></a> · <a href="https://github.com/kunalrathi17/LinkVault">Repo</a>
    </td>
    <td width="50%" valign="top">
      <a href="https://kunalrathiportfolio.vercel.app/"><img src="assets/paddock.svg" width="100%" alt="KR17 • Racing portfolio"></a>
      <p>Race in my portfolio. Find <strong>Play</strong>, pick Suzuka and hold <kbd>W</kbd> to start a timed lap.</p>
      <a href="https://kunalrathiportfolio.vercel.app/"><strong>Drive</strong></a> · <a href="https://github.com/kunalrathi17/Kunal_Rathi_Portfolio">Code</a>
    </td>
  </tr>
</table>

I also built responsive layouts and transitions with the [**E-Summit IIIT Nagpur**](https://esummit.iiitn.in/team) Web & App team.

<details>
<summary><strong>Under the hood · How does the car steer itself around Suzuka?</strong></summary>

![The Suzuka track and a diagram of two points that determine the car’s heading](assets/suzuka.svg)

The circuit is an SVG path. I sample two points on it, one under the car and one four units ahead. The car points along the line between them.

```ts
const len = path.getTotalLength()
const wrapped = ((distance % len) + len) % len
const pt = path.getPointAtLength(wrapped)
const ahead = path.getPointAtLength((wrapped + 4) % len)
const angle = Math.atan2(ahead.y - pt.y, ahead.x - pt.x)
```

The `% len` wraps the look-ahead point back to the start, so the car keeps steering through the finish line.

[See the steering code](https://github.com/kunalrathi17/Kunal_Rathi_Portfolio/blob/c1bc9d5a51e428c2487a7cb4e04da5fb840bbf45/src/components/Chapter05TrackTelemetry.tsx#L101-L111) · [Explore all ten tracks](https://github.com/kunalrathi17/Kunal_Rathi_Portfolio/blob/main/src/data/tracksData.ts)

</details>

## Play the README

![Last Lap • A two-choice racing game played entirely on GitHub](assets/last-lap.svg)

**You’re in third. Can you win in two moves?** The leaders are side by side. You have four seconds of boost, a short straight before the hairpin and a long run to the flag.

<p align="center">
  <a href="lap/attack.md"><img src="assets/boost.svg" width="49%" alt="Boost now to grab second place"></a>
  <a href="lap/save.md"><img src="assets/hold.svg" width="49%" alt="Save boost for the final straight"></a>
</p>
