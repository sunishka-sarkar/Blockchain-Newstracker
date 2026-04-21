// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title News Origin and Modification Tracker
 * @dev Immutable tracking of news origin and edit history without content moderation.
 */
contract NewsTracker {

    // --- State Variables ---
    uint256 public articleCount = 0;

    // --- Structs ---
    // Represents a single version of an article
    struct Article {
        uint256 id;
        address publisher;
        string contentHash; // The IPFS CID pointing to the actual text
        uint256 timestamp;
        uint256 originalArticleId; // 0 if it's the first version, otherwise links to the parent
        bool isEdit;
    }

    // --- Mappings ---
    // Maps an article ID to the Article details
    mapping(uint256 => Article) public articles;
    
    // Maps an original Article ID to an array of all its version IDs (for tracking history)
    mapping(uint256 => uint256[]) public articleHistory;

    // --- Events ---
    // Emitted when a brand new article is published
    event ArticlePublished(
        uint256 indexed id, 
        address indexed publisher, 
        string contentHash, 
        uint256 timestamp
    );

    // Emitted when an existing article is modified
    event ArticleEdited(
        uint256 indexed originalId, 
        uint256 indexed newId, 
        string newContentHash, 
        uint256 timestamp
    );

    // --- Modifiers ---
    // Ensures only the original author can edit their article
    modifier onlyPublisher(uint256 _articleId) {
        require(articles[_articleId].publisher == msg.sender, "Unauthorized: Only the original publisher can edit this article.");
        _;
    }

    // --- Functions ---

    /**
     * @dev Publishes a brand new article
     * @param _contentHash The IPFS hash containing the article text
     */
    function publishArticle(string memory _contentHash) public {
        require(bytes(_contentHash).length > 0, "Content hash cannot be empty");

        articleCount++;
        uint256 newId = articleCount;

        // Create the new article in storage
        articles[newId] = Article({
            id: newId,
            publisher: msg.sender,
            contentHash: _contentHash,
            timestamp: block.timestamp,
            originalArticleId: 0, // 0 indicates it is the original
            isEdit: false
        });

        // Initialize the history array with the original ID
        articleHistory[newId].push(newId);

        emit ArticlePublished(newId, msg.sender, _contentHash, block.timestamp);
    }

    /**
     * @dev Modifies an existing article, keeping the old version intact
     * @param _originalId The ID of the original article being edited
     * @param _newContentHash The IPFS hash of the updated text
     */
    function editArticle(uint256 _originalId, string memory _newContentHash) public onlyPublisher(_originalId) {
        require(articles[_originalId].id != 0, "Article does not exist");
        require(!articles[_originalId].isEdit, "Must reference the original article ID, not an edit ID");
        require(bytes(_newContentHash).length > 0, "New content hash cannot be empty");

        articleCount++;
        uint256 newEditId = articleCount;

        // Create the new version
        articles[newEditId] = Article({
            id: newEditId,
            publisher: msg.sender,
            contentHash: _newContentHash,
            timestamp: block.timestamp,
            originalArticleId: _originalId,
            isEdit: true
        });

        // Add this new edit ID to the original article's history timeline
        articleHistory[_originalId].push(newEditId);

        emit ArticleEdited(_originalId, newEditId, _newContentHash, block.timestamp);
    }

    /**
     * @dev Retrieves the entire version history timeline for an article
     * @param _originalId The ID of the original article
     * @return An array of article IDs representing the history (oldest to newest)
     */
    function getArticleHistory(uint256 _originalId) public view returns (uint256[] memory) {
        return articleHistory[_originalId];
    }
    
    /**
     * @dev Fetches a single article's details
     */
    function getArticle(uint256 _id) public view returns (
        uint256 id, 
        address publisher, 
        string memory contentHash, 
        uint256 timestamp, 
        uint256 originalArticleId, 
        bool isEdit
    ) {
        Article memory article = articles[_id];
        return (article.id, article.publisher, article.contentHash, article.timestamp, article.originalArticleId, article.isEdit);
    }
}