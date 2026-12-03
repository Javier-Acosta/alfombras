migrate((app) => {
  for (const name of ["designs", "products"]) {
    const collection = app.findCollectionByNameOrId(name);
    if (!collection.fields.getByName("video_url")) {
      collection.fields.add(new TextField({ name: "video_url", max: 2048 }));
      app.save(collection);
    }
  }
}, () => { /* Conservar enlaces cargados al revertir. */ });
