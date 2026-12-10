module.exports = {
  rootModule: {
    add: {
      'package.json': {
        file: 'package-json.hbs',
        overwrite: false,
      },
    },
  },
  rootRepo: {
    rm: {
      '.github/matchers/tap.json': true,
    },
  },
}
