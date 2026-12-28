### The numbers aren’t levels {#report-family}

#### Summary

Choose SOC 1 for financial reporting controls, SOC 2 for detailed vendor review and SOC 3 for general-use assurance.

#### Keywords

report selection, restricted use, public distribution, payroll provider, financial reporting, security diligence, Trust Services Criteria, auditor opinion

#### Captions

- Our payroll provider offers three reports. Should I just ask for the highest number?
- The numbers describe different jobs. If payroll errors could affect our financial statements, our auditors will want the first one.
- What if I’m evaluating who can access our source code on GitHub?
- Ask for SOC 2 and check that it covers the service you use. A public SOC 3 opinion leaves out the control detail you need.

#### Steps

- The route moves from the finance ledger to the security reviewer. Request SOC 2 for details about controls at the provider.
- The route moves to the public announcement. SOC 3 offers a shareable opinion without detailed controls, not a higher tier.

#### Reading

[
  {"type":"table","caption":"Match the report to the reader’s question","columns":["Report","Who uses it?","What does it address?"],"rows":[["SOC 1","Provider management, customers using the service and their financial statement auditors.","Controls at the provider relevant to customers’ internal control over financial reporting. Could payroll errors affect the amounts a customer records?"],["SOC 2","Specified parties who understand the service and its risks, such as a customer’s security reviewers.","Detailed controls against the applicable Trust Services Criteria. How does the provider restrict access to customer data?"],["SOC 3","General readers, including prospective customers.","Management’s assertion and an auditor’s opinion on the effectiveness of controls against applicable Trust Services Criteria, without the detailed tests in a SOC 2 Type 2 report."]]},
  {"type":"text","text":"For a security review of GitHub Enterprise Cloud, start by requesting SOC 2 and confirm the service is in scope. Check the intended users and distribution terms before sharing any report. SOC 1 and SOC 2 are restricted-use reports; SOC 3 is generally suitable for public distribution."}
]

#### Visualization

slide-type: guide
techniques: tree-diagram, illustration
composition: single
animation: staged-transition
devices: highlight

#### Rank

total: 90.9
scores: thesis 3, arc 2, focus 3, encoding 3, evidence 3, voice 3, memorability 2
fingerprint: f9520495cc6b
review: 7f1fce96-7df4-4e31-b0d4-6ada455632bf
rubric: 3
ranked: 2026-12-28
why: Equal branches refute a ranking: the numbers are sourced report names, not measurements. Switching to GitHub in the middle of a one-payroll-provider example briefly breaks the premise.
fix: Tree diagram: keep all three requests about payroll, including access to payroll data, under “Choose the report by the reader’s question.”
