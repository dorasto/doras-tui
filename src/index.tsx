import { TextAttributes, createCliRenderer, type SelectOption } from "@opentui/core";
import { createRoot, useKeyboard, useTerminalDimensions } from "@opentui/react";
import { useState, useEffect } from "react";
import { exec } from "child_process";

type UserData = {
    username: string;
    displayname: string;
    bio: string;
    pic: string;
};

type Block = {
    id: string;
    name: string;
    url: string;
    icon: string;
    type: string;
    page?: string;
    live?: boolean;
    metadata?: {
        "tui-name"?: string;
        [key: string]: any;
    };
    style: {
        colors: {
            primary: string;
            primary_text: string;
            primary_hex?: string;
            primary_text_hex?: string;
        };
    };
};

type Page = "home" | "profile";

function HelpPopup({ onClose, width, height }: { onClose: () => void; width: number; height: number }) {
    useKeyboard((key) => {
        if (key.name === "escape") {
            onClose();
        }
    });

    return (
        <box
            position="absolute"
            left={Math.floor((width - Math.floor(width / 2)) / 2)}
            top={Math.floor(height / 2) - 10}
            backgroundColor={"#1a1b26"}
            width={Math.floor(width / 2)}
            height={20}
            borderStyle="rounded"
            flexDirection="column"
        >
            <scrollbox
                flexGrow={1}
                focused={true}
                padding={1}
                // style={{
                //     rootOptions: {
                //         backgroundColor: "#1a1b26",
                //     },
                //     wrapperOptions: {
                //         backgroundColor: "#1a1b26",
                //     },
                //     viewportOptions: {
                //         backgroundColor: "#1a1b26",
                //     },
                //     contentOptions: {
                //         backgroundColor: "#1a1b26",
                //     },
                //     scrollbarOptions: {
                //         showArrows: true,
                //         trackOptions: {
                //             foregroundColor: "#7aa2f7",
                //             backgroundColor: "#414868",
                //         },
                //     },
                // }}
            >
                <box flexDirection="column" gap={1}>
                    <text attributes={TextAttributes.BOLD} fg="#7aa2f7">About Doras TUI</text>
                    <box>
                        <text attributes={TextAttributes.DIM}>
                            Doras.to is a centralized hub for your online presence.
                        </text>
                    </box>
                    <box>
                        <text attributes={TextAttributes.DIM}>
                            This TUI (Terminal User Interface) lets you browse Doras
                            profiles and quickly open links without leaving your terminal.
                        </text>
                    </box>
                    <box>
                        <text attributes={TextAttributes.DIM}>
                            It is bootstrapped by our public API and fully open source to those who wish to contribute to it.
                        </text>
                    </box>

                    <box>
                        <text attributes={TextAttributes.BOLD} fg="#7aa2f7">Getting Started</text>
                    </box>
                    <box>
                        <text attributes={TextAttributes.DIM}>
                            Enter a Doras username to view their profile and links.
                        </text>
                    </box>

                    <box>
                        <text attributes={TextAttributes.BOLD} fg="#7aa2f7">Keyboard Shortcuts</text>
                    </box>
                    <box flexDirection="column">
                        <box>
                            <text fg="#9ece6a">↑/↓</text>
                            <text> - Navigate through links</text>
                        </box>
                        <box>
                            <text fg="#9ece6a">Enter</text>
                            <text> - Open selected link in browser</text>
                        </box>
                        <box>
                            <text fg="#9ece6a">/</text>
                            <text> - Search for a user (on profile page)</text>
                        </box>
                        <box>
                            <text fg="#9ece6a">?</text>
                            <text> - Show this help popup</text>
                        </box>
                        <box>
                            <text fg="#9ece6a">ESC</text>
                            <text> - Go back / Close popup</text>
                        </box>
                    </box>
                </box>
            </scrollbox>

            <box backgroundColor="#1e1e2e" paddingLeft={1} justifyContent="space-between" flexDirection="row">
                <box flexDirection="row" paddingRight={2}>
                    <text fg="#9ece6a" paddingRight={1}>esc</text>
                    <text>close</text>
                </box>
                <box flexDirection="row">
                    <text fg="#9ece6a" paddingRight={1}>/</text>
                    <text>search</text>
                </box>
                <box flexDirection="row">
                    <text fg="#9ece6a" paddingRight={1}>?</text>
                    <text>help</text>
                </box>
                <box flexDirection="row">
                    <text fg="#9ece6a" paddingRight={1}>^g</text>
                    <text>github</text>
                </box>
                <box flexDirection="row">
                    <text fg="#9ece6a" paddingRight={1}>^d</text>
                    <text>doras</text>
                </box>
                {/* <text>← Back (ESC) | ↑↓ Navigate | Enter to open | / Search | ? Help</text> */}
            </box>
        </box>
    );
}

function App() {
    const [value, setValue] = useState("")
    const [userData, setUserData] = useState<UserData | null>(null)
    const [error, setError] = useState<string | null>(null)
    const [loading, setLoading] = useState(false)
    const [currentPage, setCurrentPage] = useState<Page>("home")
    const [showHelp, setShowHelp] = useState(false)

    const handleSubmit = async (username: string) => {
        if (!username.trim()) return;

        setLoading(true)
        setError(null)
        setUserData(null)

        try {
            const response = await fetch(`https://doras.to/api/user/${username.trim()}`)
            const data = await response.json()

            if (!response.ok || data.status === 404) {
                setError("User not found")
                setUserData(null)
                setLoading(false)
                return
            }

            setUserData(data)
            setError(null)
            setCurrentPage("profile")
        } catch (err) {
            setError("User not found")
            setUserData(null)
        } finally {
            setLoading(false)
        }
    }

    const handleBack = () => {
        setCurrentPage("home")
        setValue("")
        setUserData(null)
        setError(null)
    }

    useKeyboard((key) => {
        if (currentPage === "profile") return; // Skip keyboard handling on profile page

        if (showHelp) {
            if (key.name === "escape") {
                setShowHelp(false);
            }
            return;
        }

        if (key.name === "?") {
            setShowHelp(true);
        } else if (key.ctrl && key.name === "g") {
            // Open GitHub repository
            const command = process.platform === 'darwin'
                ? `open "https://github.com/tommerty/doras-tui"`
                : process.platform === 'win32'
                ? `start "https://github.com/tommerty/doras-tui"`
                : `xdg-open "https://github.com/tommerty/doras-tui"`;
            exec(command);
        } else if (key.ctrl && key.name === "d") {
            // Open Doras homepage
            const command = process.platform === 'darwin'
                ? `open "https://doras.to"`
                : process.platform === 'win32'
                ? `start "https://doras.to"`
                : `xdg-open "https://doras.to"`;
            exec(command);
        }
    });

    const { width, height } = useTerminalDimensions();

    if (currentPage === "profile" && userData) {
        return <ProfilePage userData={userData} onBack={handleBack} onNavigate={handleSubmit} />;
    }

    return (

        <box alignItems="center" justifyContent="center" flexGrow={1} backgroundColor={"#1a1b26"}>
            <box justifyContent="center" alignItems="center" flexDirection="column">
                <ascii-font font="block" text="Doras.to" />
                <text attributes={TextAttributes.DIM}>The centralized hub for your online presence</text>
                <box title="Go to a profile" style={{ border: true, height: 3, width: 50 }}>
                    <input
                        placeholder="Username"
                        value={value}
                        focused={!showHelp}
                        onInput={setValue}
                        onSubmit={handleSubmit}
                    />
                </box>

                {loading && <text fg="#FFFF00">Loading...</text>}
                {error && <text fg="#FF0000">{error}</text>}

                <box style={{ marginTop: 1 }}>
                    <text attributes={TextAttributes.DIM}>Press ? for help</text>
                </box>
            </box>

            {showHelp && <HelpPopup onClose={() => setShowHelp(false)} width={width} height={height} />}
        </box>

    );
}

function ProfilePage({ userData, onBack, onNavigate }: { userData: UserData; onBack: () => void; onNavigate: (username: string) => Promise<void> }) {
    const profileUrl = `https://doras.to/${userData.username}`;
    const [blocks, setBlocks] = useState<Block[]>([]);
    const [loadingBlocks, setLoadingBlocks] = useState(false);
    const [selectedUrl, setSelectedUrl] = useState<string | null>(null);
    const [showSearch, setShowSearch] = useState(false);
    const [searchValue, setSearchValue] = useState("");
    const [showHelp, setShowHelp] = useState(false);

    useEffect(() => {
        const fetchBlocks = async () => {
            setLoadingBlocks(true);
            try {
                const response = await fetch(`https://doras.to/api/user/${userData.username}/blocks?allblocks=true&filter=type:link,twitch&live=true`);
                const data = await response.json();

                // Remove duplicates based on URL
                const uniqueBlocks = data.reduce((acc: Block[], block: Block) => {
                    if (!acc.some(b => b.url === block.url)) {
                        acc.push(block);
                    }
                    return acc;
                }, []);

                setBlocks(uniqueBlocks);
            } catch (err) {
                console.error("Failed to load blocks", err);
            } finally {
                setLoadingBlocks(false);
            }
        };

        fetchBlocks();
    }, [userData.username]);

    // Group blocks by page
    const groupedBlocks = blocks.reduce((acc, block) => {
        const page = block.page || 'Homepage';
        if (!acc[page]) {
            acc[page] = [];
        }
        acc[page].push(block);
        return acc;
    }, {} as Record<string, Block[]>);

    // Convert blocks to SelectOptions with group headers
    const selectOptions: SelectOption[] = [];

    // Add profile URL at the top
    selectOptions.push({
        name: `View my profile`,
        description: `🔗 ${profileUrl}`,
        value: profileUrl,
    });

    // Add all blocks grouped by page
    Object.entries(groupedBlocks).forEach(([page, pageBlocks]) => {
        // Add page header as a separator option
        selectOptions.push({
            name: `── ${page.charAt(0).toUpperCase() + page.slice(1)} ──`,
            description: `${pageBlocks.length} items`,
            value: `header-${page}`,
        });
        // Add blocks as selectable options
        pageBlocks.forEach((block) => {
            const displayName = block.metadata?.["tui-name"] || block.name;
            // Add "🔴 Live now!" prefix if the block is live
            const nameWithLiveStatus = block.live 
                ? `🔴 Live now! - ${displayName}`
                : `  ${displayName}`;
            selectOptions.push({
                name: nameWithLiveStatus,
                description: block.url,
                value: block.url,
            });
        });
    });

    const openUrl = (url?: string) => {
        const targetUrl = url || profileUrl;
        const command = process.platform === 'darwin'
            ? `open "${targetUrl}?utm_source=doras-tui"`
            : process.platform === 'win32'
                ? `start "${targetUrl}?utm_source=doras-tui"`
                : `xdg-open "${targetUrl}?utm_source=doras-tui"`;

        exec(command);
    };

    const handleSearch = (username: string) => {
        if (!username.trim()) return;
        setShowSearch(false);
        setSearchValue("");
        // Navigate to new user's profile
        onNavigate(username.trim());
    };

    useKeyboard((key) => {
        if (showSearch) {
            if (key.name === "escape") {
                setShowSearch(false);
                setSearchValue("");
            }
            return;
        }

        if (showHelp) {
            if (key.name === "escape") {
                setShowHelp(false);
            }
            return;
        }

        if (key.name === "escape") {
            onBack();
        } else if (key.name === "/" || key.sequence === "/") {
            setShowSearch(true);
        } else if (key.name === "?") {
            setShowHelp(true);
        } else if (key.ctrl && key.name === "g") {
            // Open GitHub repository
            const command = process.platform === 'darwin'
                ? `open "https://github.com/tommerty/doras-tui"`
                : process.platform === 'win32'
                ? `start "https://github.com/tommerty/doras-tui"`
                : `xdg-open "https://github.com/tommerty/doras-tui"`;
            exec(command);
        } else if (key.ctrl && key.name === "d") {
            // Open Doras homepage
            const command = process.platform === 'darwin'
                ? `open "https://doras.to"`
                : process.platform === 'win32'
                ? `start "https://doras.to"`
                : `xdg-open "https://doras.to"`;
            exec(command);
        } else if (key.name === "return" && selectedUrl) {
            // Allow opening profile URL, but not headers
            if (!selectedUrl.startsWith('header-')) {
                openUrl(selectedUrl);
            }
        }
    })
    const { width, height } = useTerminalDimensions()
    return (
        <scrollbox
            style={{
                rootOptions: {
                    backgroundColor: "#1a1b26",
                },
                wrapperOptions: {
                    backgroundColor: "#1a1b26",
                },
                viewportOptions: {
                    backgroundColor: "#1a1b26",
                },
                contentOptions: {
                    backgroundColor: "#1a1b26",
                },
                scrollbarOptions: {
                    showArrows: true,
                    trackOptions: {
                        foregroundColor: "#7aa2f7",
                        backgroundColor: "#414868",
                    },
                },
            }}
            focused={!showSearch}>
            <box alignItems="center" justifyContent="center" flexGrow={1}>
                <box justifyContent="center" alignItems="center" flexDirection="column">
                    <box flexDirection="column" padding={2} width={"auto"} height={"auto"} borderStyle="rounded">
                        <ascii-font font="tiny" text={userData.displayname} />
                        <box style={{ marginTop: 1, marginBottom: 1 }}>
                            <text>{userData.bio}</text>
                        </box>

                        {loadingBlocks && (
                            <box style={{ marginTop: 1 }}>
                                <text fg="#FFFF00">Loading blocks...</text>
                            </box>
                        )}

                        {!loadingBlocks && blocks.length > 0 && (
                            <box
                                style={{
                                    marginTop: 1,
                                    height: 20,
                                }}
                            >
                                <select
                                    options={selectOptions}
                                    focused={!showSearch}
                                    onChange={(index, option) => {
                                        if (option) {
                                            setSelectedUrl(option.value);
                                        }

                                    }}
                                    showScrollIndicator
                                    style={{
                                        flexGrow: 1,
                                        backgroundColor: "#1a1b26",
                                        focusedBackgroundColor: "#1a1b26",
                                    }}
                                />
                            </box>
                        )}
                        <box borderStyle="rounded" paddingLeft={2} paddingRight={2}>
                            <text>← Back (ESC) | ↑↓ Navigate | Enter to open | / Search | ? Help</text>
                        </box>
                    </box>

                </box>
            </box>

            {showSearch && (
                <box
                    position="absolute"
                    left={Math.floor((width - Math.floor(width / 3)) / 2)}
                    top={Math.floor(height / 2) - 3}
                    backgroundColor={"#1a1b26"}
                    paddingLeft={2}
                    paddingRight={2}
                    paddingBottom={2}
                    width={Math.floor(width / 3)}
                    borderStyle="rounded"

                // style={{
                //   position: 'absolute',
                //   left: '50%',
                //   top: '50%',
                //   width: 50,
                //   height: 5,
                //   backgroundColor: '#1a1b26',
                //   border: true,
                //   borderColor: '#7aa2f7',
                //   padding: 1,
                // }}
                >
                    <box flexDirection="column" flexGrow={1}>
                        <text>Search for user:</text>
                        <box style={{ marginTop: 1 }}>
                            <input
                                placeholder="Username"
                                value={searchValue}
                                focused={showSearch}
                                onInput={setSearchValue}
                                onSubmit={handleSearch}
                            />
                        </box>
                    </box>
                </box>
            )}

            {showHelp && <HelpPopup onClose={() => setShowHelp(false)} width={width} height={height} />}
        </scrollbox>
    );
}

const renderer = await createCliRenderer();
createRoot(renderer).render(<App />);
