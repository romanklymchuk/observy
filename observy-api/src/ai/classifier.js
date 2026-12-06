// Placeholder only: real classification is performed by the separate Vision Worker.
// Do not present random species labels as actual AI predictions.
async function classifyImage(_photoPath) {
  return {
    species: "Unknown Visitor",
    confidence: null,
    scientificName: null,
    family: null,
  };
}

module.exports = { classifyImage };
