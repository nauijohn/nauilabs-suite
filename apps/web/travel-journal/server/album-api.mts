import { randomUUID } from 'node:crypto';
import {
  mkdir,
  mkdtemp,
  readFile,
  rename,
  rm,
  writeFile,
} from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { join } from 'node:path';
import type { Plugin, ViteDevServer } from 'vite';
import {
  isTripDate,
  limits,
  MAX_IMAGE_LENGTH,
  MAX_PHOTOS,
  sampleImages,
  type Album,
} from '../src/app/journal.ts';

const route = '/api/albums';
const albumId = '[a-f0-9]{32}';
const snapshotPath = new RegExp(
  `^${route}/(${albumId})(?:/([0-9]{1,2})\\.jpg)?$`,
);
const bundledImages = new Set(
  Object.keys(sampleImages).map((id) => `/photos/${id}.webp`),
);
const maximumBodySize = MAX_PHOTOS * (MAX_IMAGE_LENGTH + 5000) + 20_000;

class RequestError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

function sendJson(response: ServerResponse, status: number, body: unknown) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  response.end(JSON.stringify(body));
}

function readText(value: unknown, max: number) {
  if (typeof value !== 'string' || value.length > max) {
    throw new RequestError(400, 'The album contains invalid text.');
  }
  return value;
}

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new RequestError(400, 'The album data is invalid.');
  }
  return value as Record<string, unknown>;
}

async function readAlbum(request: IncomingMessage): Promise<Album> {
  if (request.headers['content-type']?.split(';')[0] !== 'application/json') {
    throw new RequestError(415, 'Send the album as JSON.');
  }
  if (Number(request.headers['content-length']) > maximumBodySize) {
    throw new RequestError(413, 'The album is too large to publish.');
  }
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += bytes.length;
    if (size > maximumBodySize) {
      request.resume();
      throw new RequestError(413, 'The album is too large to publish.');
    }
    chunks.push(bytes);
  }

  let input: unknown;
  try {
    input = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new RequestError(400, 'The album data is invalid.');
  }
  const album = record(input);
  const date = readText(album.date, 10);
  if (date && !isTripDate(date))
    throw new RequestError(400, 'Choose a valid trip date.');
  if (
    !Array.isArray(album.photos) ||
    album.photos.length < 1 ||
    album.photos.length > MAX_PHOTOS
  ) {
    throw new RequestError(400, `An album needs 1 to ${MAX_PHOTOS} photos.`);
  }

  return {
    title: readText(album.title, limits.title).trim() || 'Untitled trip',
    place: readText(album.place, limits.place),
    date,
    story: readText(album.story, limits.story),
    photos: album.photos.map((item: unknown, index) => {
      const photo = record(item);
      return {
        id: String(index),
        src: readText(photo.src, MAX_IMAGE_LENGTH),
        alt: readText(photo.alt, limits.alt),
        note: readText(photo.note, limits.note),
      };
    }),
  };
}

async function writeSnapshot(directory: string, album: Album) {
  const id = randomUUID().replaceAll('-', '');
  await mkdir(directory, { recursive: true });
  const staging = await mkdtemp(join(directory, '.album-'));
  try {
    for (const photo of album.photos) {
      if (bundledImages.has(photo.src)) continue;
      const data = /^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/.exec(
        photo.src,
      )?.[1];
      const bytes = data ? Buffer.from(data, 'base64') : Buffer.alloc(0);
      if (
        bytes.length < 4 ||
        bytes[0] !== 0xff ||
        bytes[1] !== 0xd8 ||
        bytes.at(-2) !== 0xff ||
        bytes.at(-1) !== 0xd9
      ) {
        throw new RequestError(400, 'An imported photo is invalid.');
      }
      await writeFile(join(staging, `${photo.id}.jpg`), bytes);
      photo.src = `${route}/${id}/${photo.id}.jpg`;
    }
    await writeFile(join(staging, 'album.json'), JSON.stringify(album));
    await rename(staging, join(directory, id));
    return id;
  } finally {
    await rm(staging, { recursive: true, force: true });
  }
}

export function albumApi(directory: string): Plugin {
  function install(server: Pick<ViteDevServer, 'middlewares'>) {
    server.middlewares.use((request, response, next) => {
      const path = request.url?.split('?')[0] ?? '';
      if (path !== route && !path.startsWith(`${route}/`)) {
        next();
        return;
      }
      void (async () => {
        if (request.method === 'POST' && path === route) {
          const album = await readAlbum(request);
          const id = await writeSnapshot(directory, album);
          sendJson(response, 201, { path: `/albums/${id}` });
          return;
        }
        const match = snapshotPath.exec(path);
        if (request.method !== 'GET' || !match) {
          throw new RequestError(404, 'Album not found.');
        }

        const [, id, photo] = match;
        const body = await readFile(
          join(
            directory,
            id,
            photo === undefined ? 'album.json' : `${photo}.jpg`,
          ),
        );
        response.writeHead(200, {
          'Content-Type':
            photo === undefined
              ? 'application/json; charset=utf-8'
              : 'image/jpeg',
          'Cache-Control': 'private, max-age=3600',
          'X-Content-Type-Options': 'nosniff',
        });
        response.end(body);
      })().catch((error: unknown) => {
        if (error instanceof RequestError) {
          sendJson(response, error.status, { message: error.message });
        } else if ((error as NodeJS.ErrnoException)?.code === 'ENOENT') {
          sendJson(response, 404, { message: 'Album not found.' });
        } else {
          console.error('Fieldnotes album storage failed', error);
          sendJson(response, 500, {
            message: 'Album storage is temporarily unavailable.',
          });
        }
      });
    });
  }

  return {
    name: 'fieldnotes-albums',
    configureServer: install,
    configurePreviewServer: install,
  };
}
