window.CracktroDeck.slide({
  id: "financial-scope",
  scope: true,
  build: ({ caseFile }) => ({
    group: "soc-1",
    notes: "What: Follow a synthetic $48,600 payroll run from a service organization’s register to the customer’s wage expense. SOC 1 concerns provider controls relevant to customers’ internal control over financial reporting.\nWhy: The customer could post a perfectly copied but unauthorized raise. Locate the payroll system and relevant control objectives in management’s description, then compare its written assertion with the independent auditor’s opinion.\nWhen: Ask the room to name a mistake that survives a matching total. Before opening the restricted report, check that the reader is provider management, a customer using the service or that customer’s financial statement auditor.",
    ...caseFile({
      kicker: "SOC 1 · Restricted to provider management, customers and their auditors",
      ref: "Synthetic · Payroll run 17",
      title: "Two matching totals, one bad rate",
      lead: "SOC 1 examines provider controls relevant to customers’ internal control over financial reporting.",
      sceneLabel: "A pay raise enters the provider’s payroll register and the customer’s ledger. The same $48,600 can appear in both even if nobody approved the raise. Compare management’s assertion with the auditor’s opinion.",
      scene({ i, box, line, text, dot, path, focus, ink, blue, amber, paleBlue, paleGold, white }) {
        const exposed = i >= 2;
        focus(() => {
          path("M45 215 H545 V190 L605 230 L545 270 V245 H45 Z", exposed ? amber : ink);
          path("M22 104 H357 L462 230 L357 356 H22 Z", exposed ? amber : ink);
          dot(397, 230, 16, white);
          text(202, 205, "Pay raise", 55, white);
          line(68, 306, 335, 306, white, 4, true);

          box(572, 57, 520, 49, blue, 24);
          path("M597 79 H1067 V353 l-47 -20 -47 20 -47 -20 -47 20 -47 -20 -47 20 -47 -20 -47 20 -47 -20 -47 20 Z", i === 1 || i === 3 ? paleBlue : white, blue, 7);
          line(625, 167, 1039, 167, blue, 4, true);
          text(832, 267, "$48,600", 87, blue);
          for (const y of [207, 252]) line(1100, y, 1184, y, ink, 19);

          box(1220, 66, 476, 301, amber, 13);
          box(1249, 54, 439, 298, white, 6);
          box(1249, 169, 439, 120, exposed ? paleGold : white);
          for (const y of [169, 289, 326]) line(1249, y, 1688, y, amber, 4);
          for (const y of [99, 162, 225, 288]) box(1204, y, 63, 15, ink, 7);
          text(1470, 267, "$48,600", 87, amber);
        });
        text(201, 280, exposed ? "Not approved" : "Approved?", 36, white);
        text(832, 137, "Payroll register", 43, blue);
        text(1470, 137, "General ledger", 43, amber);
        if (i === 3) {
          text(832, 430, "Management’s assertion     vs.     Auditor’s opinion", 39, blue);
        } else {
          text(213, 428, "Customer input", 40, amber);
          text(832, 428, i === 1 ? "Provider’s control objectives" : "Provider calculates pay", 39, blue);
          text(1463, 428, "Finance posts wages", 39, amber);
        }
      },
      states: [
        { note: "The totals agree. Would this comparison catch an unauthorized raise?" },
        { note: "Find the payroll system and its control objectives in the provider’s system description." },
        { note: "A bad rate can reach both records. The customer must also check who approved the rate." },
        { note: "Compare management’s written assertion about the system and control design with the independent auditor’s opinion." },
      ],
      sources: [
        ["AICPA · SOC 1", "https://www.aicpa-cima.com/topic/audit-assurance/audit-and-assurance-greater-than-soc-1"],
        ["AICPA · SOC overview, pp. iii–v", "https://assets.ctfassets.net/rb9cdnjh59cm/2OWr20FBWBGf2572eJ6brI/37f88d1b7540ac77c58743cc880948b4/soc-overview-document.pdf"],
      ],
    }),
  }),
});
