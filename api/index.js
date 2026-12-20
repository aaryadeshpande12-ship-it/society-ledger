let app

try {
  ;({ default: app } = await import('../server/index.js'))
} catch (error) {
  console.error('Society Ledger API failed to initialize:', error)
  app = (request, response) => {
    response.status(500).json({
      error: 'The society API failed to initialize.',
      detail: error instanceof Error ? error.message : String(error),
    })
  }
}

export default (request, response) => app(request, response)
