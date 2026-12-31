import { PAGES } from '@/content/pages';
import { API_DOCS_URL, CONTACT_EMAIL, DISCORD_URL } from '@/lib/site';
import Seo from '@/components/Seo';
import PageHeader from '@/components/PageHeader';
import Prose from '@/components/Prose';

const page = PAGES.developers;

const EXAMPLE = `# The first request returns the data and an ETag header.
curl -i "https://api.rotations.lol/v1/rotations/sales/weekly"

# Later requests send that ETag and get an empty 304 when nothing changed.
curl -i "https://api.rotations.lol/v1/rotations/sales/weekly" \\
  -H 'If-None-Match: "PASTE_THE_ETAG_HERE"'`;

export default function Developers() {
    return (
        <div className="flex flex-col">
            <Seo page={page} />
            <PageHeader page={page} />

            <Prose className="pt-10">
                <h2>What the API includes</h2>
                <p>
                    The API returns the current skin sales, featured Mythic Shop
                    offers, Sanctum banners, and Your Shop dates. It also has a
                    searchable catalog of more than 17,000 League of Legends
                    cosmetics with the sale history we have recorded. The{' '}
                    <a href={API_DOCS_URL}>interactive API documentation</a>{' '}
                    lists every route and lets you try each one in your browser.
                </p>
                <p>
                    You do not need an account or an API key, and requests from
                    a browser on any website are allowed.
                </p>

                <h2>How to poll it responsibly</h2>
                <ul>
                    <li>
                        Shop data is checked once an hour, so one request every
                        30 to 60 minutes keeps a bot or a website current.
                        Responses can be cached for at least five minutes.
                    </li>
                    <li>
                        Save the <code>ETag</code> header and send it back as{' '}
                        <code>If-None-Match</code>. The server answers with an
                        empty 304 response when nothing has changed.
                    </li>
                    <li>
                        Request only the section you need. The combined{' '}
                        <code>/v1/rotations</code> response is several megabytes
                        because it contains every discounted item.
                    </li>
                    <li>
                        Each IP address can make 60 requests per minute. Wait
                        for the time in the <code>Retry-After</code> header when
                        you receive a 429 response.
                    </li>
                    <li>
                        Send a <code>User-Agent</code> that names your project
                        and includes a way to contact you, so we can reach you
                        before a change affects your project.
                    </li>
                </ul>
                <pre className="border-border bg-card text-foreground my-6 overflow-x-auto rounded-lg border p-4 text-[13px] leading-6">
                    <code>{EXAMPLE}</code>
                </pre>

                <h2>Please use the API instead of scraping</h2>
                <p>
                    Scraping pages costs far more to serve and breaks whenever
                    the site changes, and direct database reads are blocked. The
                    API has the same public data in a stable format.
                </p>

                <h2>Questions and requests</h2>
                <p>
                    Email{' '}
                    <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> or
                    ask in the{' '}
                    <a
                        href={DISCORD_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        Rotations.lol Discord server
                    </a>{' '}
                    if you need data that the API does not have.
                </p>
            </Prose>
        </div>
    );
}
