# Head-to-Head Matrix Generator

A tool that takes team win-loss records versus opponents and displays them in a matrix table format.

## Usage

1. Upload a JSON file or select a sample dataset
2. View the generated head-to-head matrix
3. Use navigation to browse different team matchups

## Data Format

Input JSON should follow this structure:

```json
{
  "TEAM1": {
    "TEAM2": { "W": 10, "L": 8 },
    "TEAM3": { "W": 12, "L": 6 }
  },
  "TEAM2": {
    "TEAM1": { "W": 8, "L": 10 },
    "TEAM3": { "W": 9, "L": 9 }
  }
}
```

## Sample Datasets

- **Sample 1** - Sports Reference Data (8 teams)
- **Sample 2** - FedBall 2025 (10 teams)
- **Sample 3** - NOVACL (15 teams)
- **Sample 4** - Generic Sample (5 teams)

## Files

- `index.html` - Main interface
- `style.css` - Styling
- `processor.js` - Matrix processing logic
- `data/` - Sample datasets and manifest
