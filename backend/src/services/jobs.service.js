function findJobByIdOrRef(jobs, idOrRef) {
  return (jobs || []).find(
    j => j.id === idOrRef || j.fileRefNumber.replace('/', '-') === idOrRef || j.fileRefNumber === idOrRef
  );
}

module.exports = { findJobByIdOrRef };
