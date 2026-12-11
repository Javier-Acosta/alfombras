migrate((app) => {
  const collection = app.findCollectionByNameOrId("institutional_pages");
  if (!collection.fields.getByName("history_pdf")) {
    collection.fields.add(new FileField({name: "history_pdf", maxSelect: 1, maxSize: 10485760, mimeTypes: ["application/pdf"], protected: false}));
    app.save(collection);
  }
}, () => { /* Conservar los documentos publicados al revertir. */ });
