import React, { useState, useEffect } from 'react';
import {
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
  Typography,
  Chip,
  TablePagination,
  Tooltip,
  Alert,
  CircularProgress
} from '@mui/material';
import {
  Edit as EditIcon,
  Delete as DeleteIcon,
  Visibility as ViewIcon
} from '@mui/icons-material';
import { handlingRecordsService } from '../services/handlingRecordsService';
import type { HandlingSession, Animal } from '../../firestore-schema';
import { collection, getDocs, query } from 'firebase/firestore';
import { db } from '../firebaseconfig';

interface HandlingRecordsListProps {
  onEdit: (session: HandlingSession) => void;
  onDelete: (session: HandlingSession) => void;
  onView: (session: HandlingSession) => void;
  refreshTrigger?: number;
}

const HandlingRecordsList: React.FC<HandlingRecordsListProps> = ({
  onEdit,
  onDelete,
  onView,
  refreshTrigger
}) => {
  const [sessions, setSessions] = useState<HandlingSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [animals, setAnimals] = useState<Animal[]>([]);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Fetch animals from Firestore
        const animalsQuery = query(collection(db, 'animals'));
        const animalsSnapshot = await getDocs(animalsQuery);
        const animalsData = animalsSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as Animal[];
        setAnimals(animalsData);
        
        // Fetch sessions
        const sessionsData = await handlingRecordsService.getAllSessions();
        setSessions(sessionsData);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load data');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [refreshTrigger]);

  const handleChangePage = (_event: unknown, newPage: number) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement>) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const formatDate = (timestamp: unknown) => {
    if (!timestamp) return '-';
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const date = (timestamp as any).toDate ? (timestamp as any).toDate() : new Date(timestamp as string);
      return date.toLocaleDateString();
    } catch {
      return '-';
    }
  };

  const formatTime = (timestamp: unknown) => {
    if (!timestamp) return '-';
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const date = (timestamp as any).toDate ? (timestamp as any).toDate() : new Date(timestamp as string);
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '-';
    }
  };

  const paginatedSessions = sessions.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  );

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" p={4}>
        <CircularProgress />
        <Typography variant="body1" sx={{ ml: 2 }}>
          Loading handling records...
        </Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Alert severity="error" sx={{ m: 2 }}>
        {error}
      </Alert>
    );
  }

  if (sessions.length === 0) {
    return (
      <Box p={4} textAlign="center">
        <Typography variant="h6" color="text.secondary">
          No handling records found
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          Create your first handling record to get started.
        </Typography>
      </Box>
    );
  }

  return (
    <Box>
      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Date</TableCell>
              <TableCell>Animal</TableCell>
              <TableCell>Handler</TableCell>
              <TableCell>Program</TableCell>
              <TableCell>Time Out</TableCell>
              <TableCell>Time In</TableCell>
              <TableCell>Public Contact</TableCell>
              <TableCell>Treats</TableCell>
              <TableCell>Defecation</TableCell>
              <TableCell>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {paginatedSessions.map((session) => (
              <TableRow key={session.id} hover>
                <TableCell>{formatDate(session.date)}</TableCell>
                <TableCell>
                  <Typography variant="body2" fontWeight="medium">
                    {(() => {
                      const animal = animals.find(a => a.id === session.animalId);
                      return animal ? `${animal.name} (${animal.species})` : session.animalId;
                    })()}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Chip 
                    label={session.handlerInitials} 
                    size="small" 
                    variant="outlined"
                  />
                </TableCell>
                <TableCell>{session.program || '-'}</TableCell>
                <TableCell>{formatTime(session.timeOut)}</TableCell>
                <TableCell>{formatTime(session.timeIn)}</TableCell>
                <TableCell>
                  {session.publicContact ? (
                    <Chip label="Yes" color="primary" size="small" />
                  ) : (
                    <Chip label="No" variant="outlined" size="small" />
                  )}
                </TableCell>
                <TableCell>{session.treats || '-'}</TableCell>
                <TableCell>
                  {session.defecation ? (
                    <Chip label="Yes" color="warning" size="small" />
                  ) : (
                    <Chip label="No" variant="outlined" size="small" />
                  )}
                </TableCell>
                <TableCell>
                  <Box display="flex" gap={0.5}>
                    <Tooltip title="View Details">
                      <IconButton
                        size="small"
                        onClick={() => onView(session)}
                        color="primary"
                      >
                        <ViewIcon />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Edit">
                      <IconButton
                        size="small"
                        onClick={() => onEdit(session)}
                        color="primary"
                      >
                        <EditIcon />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Delete">
                      <IconButton
                        size="small"
                        onClick={() => onDelete(session)}
                        color="error"
                      >
                        <DeleteIcon />
                      </IconButton>
                    </Tooltip>
                  </Box>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      
      <TablePagination
        component="div"
        count={sessions.length}
        page={page}
        onPageChange={handleChangePage}
        rowsPerPage={rowsPerPage}
        onRowsPerPageChange={handleChangeRowsPerPage}
        rowsPerPageOptions={[5, 10, 25, 50]}
      />
    </Box>
  );
};

export default HandlingRecordsList;