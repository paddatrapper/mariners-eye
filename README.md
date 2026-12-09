# Mariner's Eye

## ✨ Features

## 💡 Usage

This section covers how to start the development server and build your project for production.

### Starting the Development Server

To start the development server with hot-reload, run the following command. The server will be accessible at [http://localhost:3000](http://localhost:3000):

```bash
yarn dev
```

### Testing

Unit tests are implemented in Vitest. Running in development will cause vitest
to watch for changes and rerun the tests each time:

```bash
yarn test:unit
```

Type checking and linting are available:

```bash
yarn type-check
yarn lint
```

### Chart data

The chart in `src/data/charts/calshot.json` comes from
[OpenStreetMap](https://www.openstreetmap.org/copyright). It is available under
the Open Database License (ODbL) 1.0, © OpenStreetMap contributors.

The chart contains the coastline, piers, breakwaters, groynes, buoys and
beacons. In OpenStreetMap, the coastline goes across the mouth of a river, and
a water area shows the river. The chart does not keep the line across the
mouth. It uses the banks of the water area. Docks that join the river are open
too.

To get the chart data again, run:

```bash
yarn chart:fetch
```

Set `OVERPASS_URL` to use a different Overpass server. Examine the changes
before you commit them.

### Scenarios

Each JSON file in `src/data/scenarios/` is one exercise.
`src/lib/scenarios/schema.ts` gives the file format. Positions are latitude
and longitude in decimal degrees. Headings and the tidal set are in degrees
true. Speeds and the tidal rate are in knots.

A vessel either goes straight from its position (`lat`, `lon`, `heading`), or
follows a `route` of waypoints. A vessel with a route starts at the first
waypoint and goes round the route without end. Make sure that no leg of a route
crosses land: the tests check this for the Free run.

### Building for Production

To build your project for production, use:

```bash
yarn build
```

(Repeat for npm, pnpm, and bun with respective commands.)

Once the build process is completed, your application will be ready for deployment in a production environment.
