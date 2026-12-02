import logging
import os

from ddgs import DDGS
from ddgs.exceptions import DDGSException
import requests

TIMEOUT = 8
logger = logging.getLogger(__name__)


def get_json(url, **params):
    response = requests.get(url, params=params, timeout=TIMEOUT)
    response.raise_for_status()
    return response.json()


def get_weather(city):
    locations = get_json(
        'https://geocoding-api.open-meteo.com/v1/search', name=city, count=1,
    ).get('results', [])
    if not locations:
        return {'error': 'City not found. Ask for a nearby city or a more specific name.'}
    place = locations[0]
    forecast = get_json(
        'https://api.open-meteo.com/v1/forecast',
        latitude=place['latitude'],
        longitude=place['longitude'],
        current='temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation',
        daily='temperature_2m_max,temperature_2m_min,precipitation_probability_max',
        timezone='auto',
        forecast_days=3,
    )
    return {
        'city': place['name'], 'region': place.get('admin1'), 'country': place.get('country'),
        'current': forecast.get('current'), 'daily': forecast.get('daily'),
        'current_units': forecast.get('current_units'), 'daily_units': forecast.get('daily_units'),
        'source': 'https://open-meteo.com/',
    }


def web_search(query):
    key = os.getenv('TAVILY_API_KEY')
    if key:
        response = requests.post(
            'https://api.tavily.com/search', headers={'Authorization': f'Bearer {key}'},
            json={'query': query, 'search_depth': 'basic', 'max_results': 5}, timeout=TIMEOUT,
        )
        response.raise_for_status()
        return {'results': [
            {'title': row['title'], 'snippet': row['content'], 'url': row['url']}
            for row in response.json().get('results', [])
        ]}

    try:
        results = DDGS(timeout=TIMEOUT).text(query, max_results=5)
        return {'results': [
            {'title': row['title'], 'snippet': row['body'], 'url': row['href']} for row in results
        ]}
    except (DDGSException, ImportError) as error:
        logger.info('DDGS web search returned no usable results (%s)', type(error).__name__)
        return {'results': [], 'error': 'Web search did not return usable results.'}


def get_news(topic):
    results = DDGS(timeout=TIMEOUT).news(topic, max_results=5)
    return {'results': [
        {'title': row['title'], 'source': row.get('source'),
         'date': row.get('date'), 'url': row['url']} for row in results
    ]}


def convert_currency(amount, from_currency, to_currency):
    base, target = from_currency.upper(), to_currency.upper()
    if base == target:
        return {'rate': 1, 'converted': amount, 'currency': target}
    try:
        data = get_json('https://api.frankfurter.dev/v1/latest', base=base, symbols=target)
    except requests.HTTPError as error:
        if error.response is not None and error.response.status_code in {400, 404, 422}:
            return {'error': 'Frankfurter does not support this currency pair.'}
        raise
    rate = data['rates'][target]
    return {'rate': rate, 'converted': round(amount * rate, 2), 'date': data['date'],
            'currency': target, 'source': 'https://frankfurter.dev/'}


def tool(name, description, properties, required=()):
    return {'type': 'function', 'function': {
        'name': name,
        'description': description,
        'parameters': {
            'type': 'object', 'properties': properties, 'required': list(required),
            'additionalProperties': False,
        },
    }}


TOOLS = [
    tool('get_weather', 'Current weather and three-day forecast for a city.',
         {'city': {'type': 'string'}}, ('city',)),
    tool('web_search', 'Search the web for current facts and prices.',
         {'query': {'type': 'string'}}, ('query',)),
    tool('get_news', 'Find recent headlines and their sources for a topic.',
         {'topic': {'type': 'string'}}, ('topic',)),
    tool('convert_currency', 'Convert using the latest available reference rate.',
         {'amount': {'type': 'number'}, 'from_currency': {'type': 'string', 'pattern': '^[A-Za-z]{3}$'},
          'to_currency': {'type': 'string', 'pattern': '^[A-Za-z]{3}$'}},
         ('amount', 'from_currency', 'to_currency')),
]

FUNCTIONS = {function.__name__: function for function in (
    get_weather, web_search, get_news, convert_currency,
)}
