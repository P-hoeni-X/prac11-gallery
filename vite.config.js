import { cpSync } from 'node:fs';

export default {
    base: './',
    plugins: [{
        name: 'gallery-assets',
        transformIndexHtml: {
            order: 'pre',
            handler(html) {
                return html.replace('<script defer', '<script type="module"');
            }
        },
        closeBundle() {
            cpSync('images', 'dist/images', { recursive: true });
        }
    }]
};
