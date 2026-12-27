// Free-to-use photos, loaded from Unsplash. The keys match ARTWORK on the server.
export const PHOTOS = {
  music: { id: "1506157786151-b8491531f063", label: "Festival crowd" },
  rock: { id: "1498038432885-c6f3f1b912ee", label: "Guitarist" },
  beatbox: { id: "1516280440614-37939bbacd81", label: "Microphone" },
  quiz: { id: "1522202176988-66273c2fd55f", label: "Friends at a table" },
  party: { id: "1530103862676-de8c9debad1d", label: "Balloons" },
  paint: { id: "1460661419201-fd4cecdf8a8b", label: "Paint brushes" },
  food: { id: "1512621776951-a57141f2eefd", label: "Salad bowl" },
  connexion: { id: "1494059980473-813e73ee784b", label: "Jigsaw pieces" },
};

const src = (id, width) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&q=75&w=${width}&h=${Math.round((width * 9) / 16)}`;

/** An event photo. `sizes` is the width it is shown at, so the browser picks the right file. */
export default function Artwork({ name, sizes, alt = "", className = "" }) {
  const { id } = PHOTOS[name] ?? PHOTOS.music;
  return (
    <img
      src={src(id, 800)}
      srcSet={[200, 400, 800, 1200, 1600].map((w) => `${src(id, w)} ${w}w`).join(", ")}
      sizes={sizes}
      alt={alt}
      width="1600"
      height="900"
      className={`aspect-video bg-ink object-cover ${className}`}
    />
  );
}
