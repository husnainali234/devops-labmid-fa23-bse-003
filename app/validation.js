// Checks the form. An empty list means the data is valid.
const LABELS = {
  name: 'Name',
  reg_no: 'Registration number',
  title: 'Assignment title',
  url: 'Submission URL',
};

const REQUIRED_FIELDS = ['name', 'reg_no', 'title', 'url'];

function validate(data) {
  const errors = [];

  for (const field of REQUIRED_FIELDS) {
    if (!data[field]) errors.push(`${LABELS[field]} is required`);
  }

  if (data.url && !/^https?:\/\/[^\s/]+/i.test(data.url)) {
    errors.push('Submission URL is invalid (must start with http:// or https://)');
  }

  return errors;
}

module.exports = validate;
