// Shared by all models: how a document looks in a JSON response.
// "_id" is renamed to "id" and the internal "__v" field is removed.
const toJSON = {
  transform(doc, converted) {
    const { _id, __v, ...fields } = converted;
    return { id: _id.toString(), ...fields };
  },
};

export default toJSON;
