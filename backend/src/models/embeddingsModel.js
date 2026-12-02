import mongoose from "mongoose";

const embeddingsSchema = new mongoose.Schema(
  {
    entityType: {
      type: String,
      required: true,
      enum:["Product", "Collection", "Order"]
    },
    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      refPath: "entityType",
    },
    embeddings: {
      type: [Number],
      required: true,
      validate: {
        validator: (arr) =>
          Array.isArray(arr) && arr.length > 0 && arr.every(Number.isFinite),
        message: "Embeddings must be a non-empty array of finite numbers",
      },
    },
  },
  {
    timestamps: true,
  },
);

embeddingsSchema.index({entityType:1, entityId:1})

const Embeddings = mongoose.model("Embeddings", embeddingsSchema);

export default Embeddings;
