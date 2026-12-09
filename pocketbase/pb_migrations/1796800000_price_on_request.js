migrate((app) => {
  const collection = app.findCollectionByNameOrId("products");
  if (!collection.fields.getByName("price_on_request"))
    collection.fields.add(new BoolField({name: "price_on_request"}));
  const price = collection.fields.getByName("priceMinor");
  price.required = false;
  price.min = 0;
  app.save(collection);
}, () => { /* Conservar la modalidad y los importes existentes al revertir. */ });
