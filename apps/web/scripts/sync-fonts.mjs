import { copyFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const srcDir = path.resolve(__dirname, '../../../assets/fonts/web')
const destDir = path.resolve(__dirname, '../public/fonts')

if (!existsSync(srcDir)) {
  process.exit(0)
}

const files = readdirSync(srcDir).filter((f) => /\.(woff2?|otf|ttf)$/i.test(f))
if (!files.length) {
  process.exit(0)
}

mkdirSync(destDir, { recursive: true })
for (const file of files) {
  copyFileSync(path.join(srcDir, file), path.join(destDir, file))
}
console.log(`Synced ${files.length} font file(s) to public/fonts`)