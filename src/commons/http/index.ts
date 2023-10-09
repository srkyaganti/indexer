import axios from 'axios'
import axiosRetry from 'axios-retry'

const httpClient = axios.create({
  timeout: 60_000, // TODO: move to config
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json'
  }
})

axiosRetry(httpClient, {
  retries: 3,
  // honors Retry-After header if present or defaults to exponential backoff
  retryDelay: (retryCount, error) => {
    if (error.response?.status === 429 && [null, undefined].includes(error.response?.headers['retry-after'])) {
      try {
        return parseInt(error.response?.headers['retry-after'], 10) * 1000
      } catch (e) {
        console.error(e)
      }
    }
    return axiosRetry.exponentialDelay(retryCount)
  },
  retryCondition: (error) => {
    // retries on network errors, retryable errors, and 429 rate limit errors
    return axiosRetry.isNetworkError(error) || axiosRetry.isRetryableError(error) || error.response?.status === 429
  }
})

export { httpClient }
