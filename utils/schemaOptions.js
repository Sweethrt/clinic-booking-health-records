// utils/schemaOptions.js
// Base options applied to every Mongoose schema in the project.
// Centralising them keeps createdAt/updatedAt, JSON shape, and versioning consistent.

function baseSchemaOptions(collectionName) {
  return {
    // Adds createdAt and updatedAt automatically.
    timestamps: true,

    // The internal __v field is noise for an MVP API — disable it.
    versionKey: false,

    // Explicit collection name so indexes and lookups are predictable.
    collection: collectionName,

    // By default, JSON responses include the document id as `id` (virtual),
    // and never expose passwordHash (belt-and-braces in case a future field
    // is fetched by mistake).
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        delete ret.passwordHash;
        return ret;
      },
    },

    toObject: { virtuals: true },
  };
}

module.exports = { baseSchemaOptions };
