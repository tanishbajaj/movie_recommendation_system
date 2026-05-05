const mongoose = require('mongoose');
mongoose.connect('mongodb://localhost:27017/movieverse').then(async () => {
  const m = await mongoose.connection.db.collection('movies').find({ 'reviews.0': { $exists: true } }).toArray();
  console.log('Movies with reviews:', m.length);
  if(m.length) console.log(JSON.stringify(m[0].reviews, null, 2));
  
  const top = await mongoose.connection.db.collection('movies').aggregate([
    { $unwind: "$reviews" },
    {
      $group: {
        _id: { director: "$director", movie: "$title" },
        avgMovie: { $avg: "$reviews.rating" },
      },
    },
    {
      $group: {
        _id: "$_id.director",
        avgRating: { $avg: "$avgMovie" },
      },
    },
    { $sort: { avgRating: -1 } },
    { $limit: 3 },
  ]).toArray();
  console.log('Top Directors output:', top);
  
  process.exit();
});
