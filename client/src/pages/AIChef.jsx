import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import {
  ArrowLeft,
  ChefHat,
  Send,
  Plus,
  Bot,
  User,
  MessageSquare,
  Trash2,
  Menu,
  X
} from "lucide-react";
import "./AIChef.css";

const API_URL = "http://localhost:5000/api";

const INITIAL_MESSAGE = {
  role: "assistant",
  content:
    "Hi! I'm your Smart Kitchen AI Chef. Tell me what ingredients you have, and I'll help you decide what to cook."
};

const AIChef = () => {
  const navigate = useNavigate();
  const messagesEndRef = useRef(null);

  const [messages, setMessages] = useState([
    INITIAL_MESSAGE
  ]);

  const [input, setInput] = useState("");
  const [chatId, setChatId] = useState(null);
  const [loading, setLoading] = useState(false);

  const [chatHistory, setChatHistory] = useState([]);
  const [historyLoading, setHistoryLoading] =
    useState(true);

  const [historyOpen, setHistoryOpen] =
    useState(false);

  // ==================================================
  // LOAD CHAT HISTORY
  // ==================================================

  useEffect(() => {
    loadChatHistory();
  }, []);

  const loadChatHistory = async () => {
    const token =
      localStorage.getItem("token");

    if (!token) {
      navigate("/login");
      return;
    }

    try {
      setHistoryLoading(true);

      const response = await fetch(
        `${API_URL}/chat/history`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data =
        await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
            "Unable to load chat history"
        );
      }

      setChatHistory(
        data.chats || []
      );

    } catch (error) {
      console.error(
        "Chat history error:",
        error
      );
    } finally {
      setHistoryLoading(false);
    }
  };

  // ==================================================
  // LOAD SINGLE CHAT
  // ==================================================

  const loadChat = async (id) => {
    if (loading) return;

    const token =
      localStorage.getItem("token");

    if (!token) {
      navigate("/login");
      return;
    }

    try {
      const response = await fetch(
        `${API_URL}/chat/${id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data =
        await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
            "Unable to load chat"
        );
      }

      setChatId(data.chat._id);

      setMessages(
        data.chat.messages || [
          INITIAL_MESSAGE
        ]
      );

      setHistoryOpen(false);

    } catch (error) {
      console.error(
        "Load chat error:",
        error
      );
    }
  };

  // ==================================================
  // DELETE CHAT
  // ==================================================

  const deleteChat = async (
    event,
    id
  ) => {
    event.stopPropagation();

    const token =
      localStorage.getItem("token");

    if (!token) {
      navigate("/login");
      return;
    }

    const confirmed =
      window.confirm(
        "Delete this chat permanently?"
      );

    if (!confirmed) {
      return;
    }

    try {
      const response = await fetch(
        `${API_URL}/chat/${id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data =
        await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
            "Unable to delete chat"
        );
      }

      setChatHistory((prev) =>
        prev.filter(
          (chat) =>
            chat._id !== id
        )
      );

      if (chatId === id) {
        startNewChat();
      }

    } catch (error) {
      console.error(
        "Delete chat error:",
        error
      );
    }
  };

  // ==================================================
  // AUTO SCROLL
  // ==================================================

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth"
    });
  }, [messages, loading]);

  // ==================================================
  // SEND MESSAGE
  // ==================================================

  const sendMessage = async () => {
    const text =
      input.trim();

    if (!text || loading) {
      return;
    }

    const token =
      localStorage.getItem("token");

    if (!token) {
      navigate("/login");
      return;
    }

    setMessages((prev) => [
      ...prev,
      {
        role: "user",
        content: text
      }
    ]);

    setInput("");
    setLoading(true);

    try {
      const response =
        await fetch(
          `${API_URL}/chat/message`,
          {
            method: "POST",
            headers: {
              "Content-Type":
                "application/json",
              Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({
              message: text,
              chatId
            })
          }
        );

      const data =
        await response.json();

      // ==================================================
      // DOMAIN BLOCK
      // ==================================================

      if (
        data.domainBlocked
      ) {
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: data.message
          }
        ]);

        return;
      }

      if (!response.ok) {
        throw new Error(
          data.message ||
            "AI assistant failed"
        );
      }

      if (
        !chatId &&
        data.chatId
      ) {
        setChatId(data.chatId);

        // Refresh history so the new
        // conversation immediately appears.
        loadChatHistory();
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.message
        }
      ]);

    } catch (error) {
      console.error(
        "AI Chef error:",
        error
      );

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            error?.message ||
            "Sorry, I couldn't process your request right now. Please try again."
        }
      ]);

    } finally {
      setLoading(false);
    }
  };

  // ==================================================
  // KEYBOARD
  // ==================================================

  const handleKeyDown = (
    event
  ) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey
    ) {
      event.preventDefault();
      sendMessage();
    }
  };

  // ==================================================
  // NEW CHAT
  // ==================================================

  const startNewChat = () => {
    setMessages([
      INITIAL_MESSAGE
    ]);

    setChatId(null);
    setInput("");
    setHistoryOpen(false);
  };

  // ==================================================
  // FORMAT DATE
  // ==================================================

  const formatChatDate = (
    date
  ) => {
    if (!date) {
      return "";
    }

    return new Date(
      date
    ).toLocaleDateString(
      "en-IN",
      {
        day: "numeric",
        month: "short"
      }
    );
  };

  return (
    <div className="ai-chef-page">

      {/* ==============================================
          HEADER
      ============================================== */}

      <header className="ai-chef-header">

        <div className="ai-chef-header-left">

          <button
            className="ai-chef-back"
            onClick={() =>
              navigate("/home")
            }
            title="Back"
          >
            <ArrowLeft size={20} />
          </button>

          <button
            className="history-mobile-button"
            onClick={() =>
              setHistoryOpen(
                !historyOpen
              )
            }
            title="Chat history"
          >
            {historyOpen ? (
              <X size={20} />
            ) : (
              <Menu size={20} />
            )}
          </button>

          <div className="ai-chef-brand-icon">
            <ChefHat size={22} />
          </div>

          <div>
            <h1>AI Chef</h1>
            <p>
              Your smart kitchen assistant
            </p>
          </div>

        </div>

        <button
          className="new-chat-button"
          onClick={startNewChat}
        >
          <Plus size={18} />
          <span>
            New Chat
          </span>
        </button>

      </header>

      {/* ==============================================
          MAIN LAYOUT
      ============================================== */}

      <div className="ai-chef-layout">

        {/* ============================================
            CHAT HISTORY
        ============================================ */}

        <aside
          className={`chat-history-sidebar ${
            historyOpen
              ? "history-open"
              : ""
          }`}
        >

          <div className="chat-history-header">

            <div>
              <h2>
                Chat History
              </h2>

              <p>
                Your saved conversations
              </p>
            </div>

            <button
              className="history-new-button"
              onClick={
                startNewChat
              }
              title="New chat"
            >
              <Plus size={17} />
            </button>

          </div>

          <div className="chat-history-list">

            {historyLoading ? (
              <div className="history-empty">
                Loading chats...
              </div>
            ) : chatHistory.length === 0 ? (
              <div className="history-empty">

                <MessageSquare
                  size={24}
                />

                <p>
                  No previous chats
                  yet.
                </p>

                <span>
                  Your AI Chef
                  conversations will
                  appear here.
                </span>

              </div>
            ) : (
              chatHistory.map(
                (chat) => (
                  <button
                    key={chat._id}
                    className={`history-chat-item ${
                      chatId ===
                      chat._id
                        ? "active"
                        : ""
                    }`}
                    onClick={() =>
                      loadChat(
                        chat._id
                      )
                    }
                  >

                    <div className="history-chat-icon">
                      <MessageSquare
                        size={16}
                      />
                    </div>

                    <div className="history-chat-info">

                      <strong>
                        {chat.title ||
                          "New Chat"}
                      </strong>

                      <span>
                        {formatChatDate(
                          chat.lastMessageAt
                        )}
                      </span>

                    </div>

                    <button
                      className="history-delete-button"
                      onClick={(event) =>
                        deleteChat(
                          event,
                          chat._id
                        )
                      }
                      title="Delete chat"
                    >
                      <Trash2
                        size={15}
                      />
                    </button>

                  </button>
                )
              )
            )}

          </div>

        </aside>

        {/* ============================================
            CHAT
        ============================================ */}

        <div className="ai-chef-main">

          <main className="ai-chef-chat">

            {/* WELCOME */}

            {!chatId &&
              messages.length ===
                1 && (
                <div className="ai-chef-welcome">

                  <div className="welcome-icon">
                    <Bot
                      size={28}
                    />
                  </div>

                  <h2>
                    What can I help
                    you cook?
                  </h2>

                  <p>
                    Tell me your
                    ingredients, ask
                    for a recipe, or
                    get help planning
                    your meals.
                  </p>

                  <div className="suggestion-list">

                    <button
                      onClick={() =>
                        setInput(
                          "I have paneer and tomatoes. What can I cook?"
                        )
                      }
                    >
                      I have paneer and
                      tomatoes
                    </button>

                    <button
                      onClick={() =>
                        setInput(
                          "Suggest a healthy vegetarian dinner"
                        )
                      }
                    >
                      Suggest a healthy
                      dinner
                    </button>

                    <button
                      onClick={() =>
                        setInput(
                          "Help me plan meals for tomorrow"
                        )
                      }
                    >
                      Help me plan
                      tomorrow's meals
                    </button>

                  </div>

                </div>
              )}

            {/* MESSAGES */}

            <div className="messages-container">

              {messages.map(
                (
                  message,
                  index
                ) => (
                  <div
                    key={index}
                    className={`message-row ${
                      message.role ===
                      "user"
                        ? "user-message"
                        : "assistant-message"
                    }`}
                  >

                    <div className="message-avatar">
                      {message.role ===
                      "user" ? (
                        <User
                          size={17}
                        />
                      ) : (
                        <Bot
                          size={17}
                        />
                      )}
                    </div>

                    <div className="message-bubble">

                      <ReactMarkdown>
                        {
                          message.content
                        }
                      </ReactMarkdown>

                    </div>

                  </div>
                )
              )}

              {loading && (
                <div className="message-row assistant-message">

                  <div className="message-avatar">
                    <Bot size={17} />
                  </div>

                  <div className="message-bubble typing">

                    <span></span>
                    <span></span>
                    <span></span>

                  </div>

                </div>
              )}

              <div
                ref={
                  messagesEndRef
                }
              />

            </div>

          </main>

          {/* INPUT */}

          <div className="ai-chef-input-area">

            <div className="ai-chef-input-box">

              <textarea
                value={input}
                onChange={(event) =>
                  setInput(
                    event.target.value
                  )
                }
                onKeyDown={
                  handleKeyDown
                }
                placeholder="Ask your AI Chef anything..."
                rows={1}
                disabled={loading}
              />

              <button
                className="send-button"
                onClick={
                  sendMessage
                }
                disabled={
                  !input.trim() ||
                  loading
                }
                title="Send message"
              >
                <Send size={19} />
              </button>

            </div>

            <p className="input-note">
              AI Chef can make
              mistakes. Always
              verify important
              cooking and food-safety
              information.
            </p>

          </div>

        </div>

      </div>

    </div>
  );
};

export default AIChef;