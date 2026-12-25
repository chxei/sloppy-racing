import { readFileSync } from 'node:fs'

// Preload images before either renderer creates its textures.
export function images(names = ['riviera', 'coast', 'alpine', 'fir', 'palm', 'rock', 'cars']) {
  return names
    .map((name) => {
      const data = readFileSync('assets/' + name + '.webp', 'base64')
      return `<img hidden id="art-${name}" alt="" src="data:image/webp;base64,${data}">`
    })
    .join('')
}
