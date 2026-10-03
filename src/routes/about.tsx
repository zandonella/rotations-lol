import { Link } from 'react-router';
import { PAGES } from '@/content/pages';
import { CONTACT_EMAIL, DISCORD_URL } from '@/lib/site';
import Seo from '@/components/Seo';
import PageHeader from '@/components/PageHeader';
import Prose from '@/components/Prose';
import { SupportCard } from '@/components/Support';

const page = PAGES.about;

export default function About() {
    return (
        <div className="flex flex-col">
            <Seo
                page={page}
                jsonLd={[
                    {
                        '@type': 'AboutPage',
                        name: page.title,
                        description: page.description,
                        url: 'https://rotations.lol/about',
                    },
                ]}
            />
            <PageHeader page={page} />

            <div className="flex flex-col gap-16 pt-10">
                <Prose>
                    <h2>What Rotations.lol does</h2>
                    <p>
                        League of Legends rotates its store constantly. The
                        Mythic Shop resets every day and every week, a new skin
                        sale starts every week, Sanctum banners come and go, and
                        Your Shop returns a few times a year. Rotations.lol
                        keeps track of all of it so you can check the shop in a
                        few seconds from any device.
                    </p>
                    <ul>
                        <li>
                            The <Link to="/mythic">Mythic Shop tracker</Link>{' '}
                            shows today’s daily, weekly, and biweekly offers
                            with live countdowns.
                        </li>
                        <li>
                            The <Link to="/sales">skin sale page</Link> lists
                            every discounted skin, chroma, and bundle in this
                            week’s sale.
                        </li>
                        <li>
                            The{' '}
                            <Link to="/mythic/history">
                                Mythic Shop history
                            </Link>{' '}
                            records every past rotation so you can see when a
                            skin was last available.
                        </li>
                        <li>
                            The{' '}
                            <Link to="/sanctum-calculator">
                                Sanctum calculator
                            </Link>{' '}
                            and <Link to="/your-shop">Your Shop tracker</Link>{' '}
                            cover the rest of the store.
                        </li>
                        <li>
                            The <Link to="/catalog">catalog</Link> lists more
                            than 16,000 cosmetics that you can wishlist for free
                            email alerts.
                        </li>
                    </ul>

                    <h2>Where the data comes from</h2>
                    <p>
                        Item names and images come from CommunityDragon, the
                        community maintained archive of League of Legends game
                        data. Live shop data is read from the League client
                        after each reset and saved automatically, so the site
                        reflects what players actually see in the store. Riot
                        Games controls every rotation, and Rotations.lol only
                        reports what is publicly available.
                    </p>

                    <h2>Your privacy</h2>
                    <p>
                        You never need a Riot account to use Rotations.lol, and
                        the site never touches your game account. The only
                        personal information stored is the email address you use
                        for wishlist alerts. The{' '}
                        <Link to="/privacy">privacy policy</Link> explains the
                        details, including analytics and advertising, and the{' '}
                        <Link to="/terms">terms of use</Link> cover acceptable
                        use of the site.
                    </p>

                    <h2>Who makes it</h2>
                    <p>
                        Rotations.lol is an independent project that is built
                        and maintained by a single developer. It is free to use,
                        and ads and community support keep the servers and email
                        alerts running.
                    </p>
                    <p>
                        Feedback and bug reports are always welcome. You can
                        email{' '}
                        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>{' '}
                        or join the{' '}
                        <a
                            href={DISCORD_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            Rotations.lol Discord server
                        </a>
                        .
                    </p>

                    <h2>Affiliation</h2>
                    <p>
                        Rotations.lol is not endorsed by Riot Games and does not
                        reflect the views or opinions of Riot Games or anyone
                        officially involved in producing or managing Riot Games
                        properties. Riot Games and all associated properties are
                        trademarks or registered trademarks of Riot Games, Inc.
                    </p>
                </Prose>

                <SupportCard location="about" />
            </div>
        </div>
    );
}
