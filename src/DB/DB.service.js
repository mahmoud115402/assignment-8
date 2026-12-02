export const create = async ({ model, data, options = {} } = {}) => {
  return await model.create([data], options);
};

export const findOne = async ({ model, filter, options = {
  filter
} } = {}) => {
  return await model.findOne(filter, null, options);
};

export const findById = async ({ model, id, options = {} } = {}) => {
  return await model.findById(id, null, options);
};

export const findByIdAndUpdate = async ({
  model,
  id,
  update,
  options = {},
} = {}) => {
  return await model.findByIdAndUpdate(id, update, {
    new: true,
    runValidators: true,
    ...options,
  });
};

export const find = async ({ model, filter, options = {} } = {}) => {
    const data = model.find(filter)
    if (options?.limit) data.limit(options?.limit)
    if (options?.skip) data.skip(options?.skip)
    if (options?.sort) data.sort(options?.sort)
    if (options?.populate) data.populate(options?.populate)

    return data.exec()
}