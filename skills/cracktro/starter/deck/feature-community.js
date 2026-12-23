// The community wall: github/gh-aw's README "Community Contributions" list as aw.crew({ layout: "community" }) (CSS in .ct-cmy-*).
// Snapshot of github/gh-aw README.md at 59de3eaf66d01c49aa88b2c7e240cf30346ca2aa (2026-12-11): each entry is a login and
// the number of its community-labelled issues that were closed. Refresh with
//   gh api repos/github/gh-aw/readme --jq .content | base64 -d | sed -n '/^## 🌍 Community Contributions/,/^## /p'
// then keep the README order within each count, highest count first, and update SNAPSHOT, the label and the notes.
window.CracktroDeck.slide({
  id: "feature-community",
  css: `
    .ct-cmy-board { display: grid; grid-template-rows: auto 1fr auto; gap: 22px; padding: 4px 0 0; }
    .ct-cmy-note { margin: 0; font: 600 30px/1.2 var(--sans); color: #c9d1d9; }
    .ct-cmy-note b { color: var(--ac); font-weight: 700; }
  `,
  build: ({ h, head, em }) => {
    const { aw } = window.CracktroDeck;
    const SNAPSHOT = "11 Dec 2026";
    // login:closed-issues, highest first.
    const DATA = [
      "yskopets:53 strawgate:48 jaroslawgajewski:47 dsyme:44 ekbritecore:32 samuelkahessay:30 theletterf:30",
      "bryanchen-d:25 bbonafed:23 corygehr:22 benissimo:20 alondahari:19 MattSkala:17 sg650:17 tore-unumed:17",
      "johnwilliams-12:15 dsfaccini:14 IEvangelist:14 microsasa:13 mnkiefer:13 sudivate:13 benvillalobos:12",
      "jeffhandley:12 niebloomj:12 norrietaylor:12 anthonymastreanvae:11 blozano-tt:11 github-actions:11 ivancea:11",
      "loganrosen:11 deyaaeldeen:10 mason-tim:10 PureWeen:10 Calidus:9 danielmeppiel:9 grahame-white:9 heiskr:9",
      "seesharprun:9 v1v:9 arthurfvives:8 lpcox:8 chrizbo:7 fr4nc1sc0-r4m0n:7 mrjf:7 SivaKesava1:7 angelica-moreira:6",
      "arezero:6 DeagleGross:6 Etienne-M:6 Evangelink:6 j-srodka:6 jitran:6 kdowswell:6 srgibbs99:6 straub:6",
      "tsm-harmoney:6 ckittel:5 ilja:5 JamesNK:5 JeffreyCA:5 johnpreed:5 jonathanpeppers:5 kbreit-insight:5",
      "mrfelton:5 Nick-VdP:5 rbstp:5 WilliamBerryiii:5 zarenner:5 danquirk:4 davidslater:4 drehelis:4 dsibilio:4",
      "gh-antoine-brechon:4 jamesadevine:4 JanKrivanek:4 kaovilai:4 kkruel8100:4 matiloti:4 MauroDruwel:4 pholleran:4",
      "rabo-unumed:4 reggie-k:4 rhardouin:4 rspurgeon:4 seangibeault:4 sigh71:4 susmahad:4 trask:4 wtgodbe:4",
      "abbottships:3 bmerkle:3 consulthys:3 Corb3nik:3 crmitchelmore:3 dholmes:3 eaftan:3 eedorenko:3 envygit-bot:3",
      "fbecar22:3 holwerda:3 igolaizola:3 jansdhillon:3 lupinthe14th:3 marekjagielski:3 Mossaka:3 neta-vega:3",
      "NicoAvanzDev:3 not-mksv:3 radiantspace:3 ricohomewood:3 romainh-betclic:3 Rubyj:3 salekseev:3",
      "shubhamtanwar23:3 soarkit:3 steliosfran:3 szabta89:3 Tarekchehahde:3 timdittler:3 timjansenortec:3 veverkap:3",
      "ViktorHofer:3 Yoyokrazy:3 a-sjogren-accenture:2 abillingsley:2 adamhenson:2 ajfeldman6:2 alexsiilvaa:2",
      "alvistar:2 anthonyhull-ford:2 babaakihiro:2 BenjaminMichaelis:2 boydj:2 camposbrunocampos:2 CatsMiaow:2",
      "chrisfregly:2 CiscoRob:2 cknight:2 cogni-ai-ee:2 corymhall:2 cristiano-turba:2 Dan-Co:2 devantler:2",
      "dfrysinger:2 dhrapson:2 Dongbumlee:2 dsolteszopyn:2 edgeq:2 ericstj:2 flatiron32:2 funkymonkeyjam:2 golivax:2",
      "GregoireW:2 gregsmi:2 h3y6e:2 HardMax71:2 harrisoncramer:2 Janpot:2 JasonYeMSFT:2 jhamon:2 johndowns:2",
      "JohnMarsden24:2 jonas-harmoney:2 JoshGreenslade:2 jsoref:2 labudis:2 lilseyi:2 maikelvdh:2 MatthewBunker:2",
      "MatthewLabasan-NBCU:2 MH0386:2 michen00:2 mmatur:2 molson504x:2 MureedSultan:2 mvdbos:2 mwpastore:2 nestele:2",
      "NikolajBjorner:2 polmichel:2 prpercival:2 pvds:2 r-garcia-de-oliveira:2 rabeckett:2 ryckmansm:2 sabbasi3:2",
      "SanthoshNandha:2 Shazwazza:2 shbernal:2 syarihu:2 tspascoal:2 UncleBats:2 verkyyi:2 vishalagrawal-jisr:2",
      "williammartin:2 ZhouZihan37:2 zkoppert:2 aaronspindler:1 adam-cobb:1 adamtasteslikegood:1 Adarsh1999:1",
      "adhikjoshi:1 aharper-srsacquiom:1 ahmadabdalla:1 akkikumar72:1 AkshatRaj00:1 alanpeabody:1 alcastaneda:1",
      "AlexanderWert:1 AlexDeMichieli:1 alirezamirian:1 AmoebaChant:1 AnandhaSivam-00:1 aoxiangtianyu-go:1 apenab:1",
      "arabkin:1 Arithmomaniac:1 Artur-:1 asatara:1 askpaisa:1 askpt:1 astefan:1 awoisoak:1 b-dantas:1 b2pacific:1",
      "bartul:1 beardofedu:1 beingminimal:1 bindsi:1 bjartenilsen:1 blavity-machine-user:1 Bra1nFartz:1",
      "BrandonLewis:1 brendanlapuma:1 bryanknox:1 bshore-bf:1 carlincherry:1 carlosflorencio:1 chepa92:1 CKGrafico:1",
      "clementbolin:1 DaanLucas:1 dagecko:1 Daidanny008:1 Dan-Albrecht:1 danielmarbach:1 darwin-gonzales:1 davep95:1",
      "David-Taylor-Aurora:1 davidkarlsen:1 davidRchSenacor:1 dbudym-cs:1 dessertcode:1 dgolombek:1 DimaBir:1",
      "DjShah99:1 dkurepa:1 dneimke:1 DogeAmazed:1 doughgle:1 DrPye:1 duncankmckinnon:1 edburns:1 elefthei:1",
      "elika56:1 emexelem:1 enbw-mmattes:1 eran-medan:1 ericchansen:1 Esomoire-consultancy-Company:1 fchareyr:1",
      "FDevTakima:1 ferryhinardi:1 florianbader:1 foolishsailor:1 G1Vh:1 GandrotulaRajesh:1 GKersten:1 glitch-ux:1",
      "graphaelli:1 h-no:1 haavamoa:1 haolpku:1 heaversm:1 hermanho:1 holymaloney:1 hpsin:1 hrishikeshathalye:1",
      "ianreay:1 Infinnerty:1 insop:1 JaganGopalkrish:1 Janik135:1 JanProvaznik:1 Jasper13006:1 jbaruch:1 jcooklin:1",
      "jeremiah-snee-openx:1 jeremymeng:1 jfomhover:1 jiec-msft:1 JKamsker:1 jkim323:1 jkupaMSFT:1 joesturge:1",
      "joperezr:1 joshjohanning:1 joshuadavidson:1 jpelgrom:1 jsalmassy:1 jsphstls:1 jsquire:1 jtaylorisbell:1",
      "jtempler:1 jtracey93:1 JTrillo:1 karl-petter-sj:1 katriendg:1 kaush:1 KB1RMA:1 KGoovaer:1 Knufle:1",
      "Krzysztof-Cieslak:1 kthompson:1 kubaflo:1 KushnirT:1 l-trotta:1 ladamski:1 laysa-enmacc:1 lbenie:1 lecoursen:1",
      "lfgcampos:1 lindeberg:1 lkraav:1 look:1 Louibof:1 ludoviclafole:1 lukeed:1 lumaxis:1 lutztech-ml:1 lw396:1",
      "lxghtless:1 m-titov:1 mark-hingston:1 massirr:1 mattcosta7:1 mattfrear:1 mavam:1 maxbeizer:1 maxknv:1",
      "mcantrell:1 mdashrraf:1 mhavelock:1 misrarim:1 mlinksva:1 mmeeuwa:1 MrSanchez:1 MSroczynski3:1 mstrathman:1",
      "mthalman:1 mur6:1 Muradbarakat1986:1 myaschmitz:1 NadyaDrozdova:1 nateberkopec:1 NicolasRannou:1 nihal467:1",
      "Nikhil-Anand-DSG:1 nmeisenzahl:1 nodecoda:1 ns-jcavarroc:1 octatone:1 olaservo:1 oscarvalenzuelab:1",
      "patrickmontalto:1 PaulAylward2:1 paxw-panevo:1 pelikhan:1 peter-hendy:1 petercort:1 pethers:1 pgaskin:1",
      "Phonesis:1 pickypg:1 Pierrci:1 plengauer:1 pmalarme:1 ppusateri:1 praveenkuttappan:1 prinsloopieter:1",
      "qwert666:1 racedale:1 rafael-unloan:1 rdoume:1 reiinoldo:1 remypanicker:1 rmarinho:1 robertdewilde-dev:1",
      "robinmam:1 ruokun-niu:1 SadriG91:1 salmanmkc:1 samus-aran:1 sbodapati-gfm:1 sebastianbiallas:1",
      "sergei-matheson:1 shaeck:1 shawnHartsell:1 shea-parkes:1 shiran-gutsy:1 sholub-dev:1 siyo-rms:1 ssulei7:1",
      "stacktick:1 stefankrzyz:1 stephen2002119:1 stephlocke:1 suffianhamzah:1 swimmesberger:1 tadelesh:1",
      "talk2MeGooseman:1 tbrandenburg:1 ternarybits:1 tgrace-vl:1 thatapplefreak:1 Thetanner:1 thi-feonir:1",
      "ThomasStarkInc:1 tinytelly:1 tobio:1 tomasmed:1 tomforsell525:1 tsotnikov:1 tvu4-wowcorp:1 tylersmalley:1",
      "ujjwalD16:1 vchatela:1 virenpepper:1 vrumiantsev:1 whoschek:1 wizardofosmium:1 wolfgangcolsman:1 xirzec:1",
      "xpepper:1 yaananth:1 yldgio:1 YoavLax:1 yosuakoeswandy:1 YuliiaKovalova:1",
    ].join(" ");
    const people = DATA.split(" ").map(e => {
      const [login, n] = e.split(":");
      return { login, closed: Number(n) };
    });
    const member = (/** @type {{ login: string, closed: number }} */ p) => ({ login: p.login, role: `${p.closed} resolved issue${p.closed === 1 ? "" : "s"}` });
    const back = people.filter(p => p.closed > 1);
    const once = people.filter(p => p.closed === 1);
    const wall = aw.crew({
      layout: "community",
      width: 1640,
      height: 600,
      min: 40,
      groups: [
        { name: "Came back", color: "#5fed83", members: back.map(member) },
        { name: "First resolved issue", color: "#79c0ff", members: once.map(member) },
      ],
    });
    wall.el.setAttribute("data-cr-chart", "");
    // Each cohort and its live count enter together via the crew's cw-in animation.
    for (const tally of wall.el.querySelectorAll(".cw-ch")) tally.setAttribute("data-cr-chart-mark", "");
    wall.el.setAttribute("role", "img");
    wall.el.setAttribute(
      "aria-label",
      `github/gh-aw community wall, snapshot ${SNAPSHOT}: ${people.length} community members had a community issue resolved; ${back.length} of them had two or more resolved, ${once.length} had one.`
    );
    const el = h(
      "section",
      { class: "slide ct features ct-cmy" },
      head("Features · teams", ["A community wall: ", em(`${people.length} people`), ", one grid"]),
      h(
        "div",
        { class: "ct-cmy-board" },
        h("div", { class: "ct-demo-label" }, `github/gh-aw README · Community Contributions · snapshot ${SNAPSHOT}`),
        wall.el,
        h("p", { class: "ct-cmy-note", "aria-hidden": "true" }, h("b", {}, `${back.length} came back`), ` for a second resolved issue; avatars keep 40px and overlap rather than shrink.`)
      )
    );
    return {
      id: "feature-community",
      group: "features",
      notes:
        `What: aw.crew with layout "community" draws the contributor wall that open-source READMEs carry: github/gh-aw's Community Contributions list, ${people.length} people whose community-labelled issues were closed, snapshot ${SNAPSHOT} (README at 59de3eaf). ${back.length} had two or more resolved, ${once.length} had one. Avatars hold a 40px minimum and overlap when the wall is full; their images load only when the slide first shows. Everyone flocks in from the bottom, left and right edges, highest count first, steering around each other (aw.flock boids) before landing in their seats while the group counts climb.\nWhy: A README thank-you list becomes a slide without hand-placing hundreds of faces.\nWhen: Hover an avatar to lift it and read its count. Faces follow the deck's people mode: mascots by default, GitHub avatars only when the layout sets people: github.`,
      el,
      enter() {
        wall.reset?.();
      },
      loop: { bindings: { "--wall-ms": "t * 1000" } },
      tick(_, frame) {
        wall.tick?.(frame.values["--wall-ms"]);
      },
    };
  },
});
