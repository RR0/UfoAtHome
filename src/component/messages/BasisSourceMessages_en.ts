import type { BasisSourceMessages } from "../BasisInputElement.js"

export const basisSourceMessages_en: BasisSourceMessages = {
  field: "What it rests on",
  kinds: {
    none: "Nothing named",
    said: "What the witness said",
    document: "A document",
    picture: "A picture of the recording",
    tool: "A tool"
  },
  interviewField: "Interview",
  segmentField: "Passage",
  documentField: "Title",
  atField: "Where in it (page, question)",
  urlField: "Address",
  pictureField: "Picture",
  toolField: "Tool (IPACO, QGIS, a theodolite)",
  fitted: "Fitted by the author of a reading to test a hypothesis: that is where it comes from, and it rests on nothing else.",
  segmentUnnamed: "Turn {n}",
  openSaid: "See it in the interview",
  interviewOnly: "The case's interview",
  incoherence: {
    "established-on-said": "Established is what owes nothing to the account, and this rests on what the witness said: stated, or derived when worked out of it.",
    "fitted-with-source": "Fitted is turned by the author of a reading to test a hypothesis, and rests on nothing else: a value that names a source is stated, derived, measured or assumed."
  }
}
