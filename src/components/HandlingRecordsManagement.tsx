import React, { useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  Button,
  Stack,
  Snackbar,
  Alert
} from '@mui/material';
import { Add as AddIcon } from '@mui/icons-material';
import HandlingRecordsList from './HandlingRecordsList';
import HandlingRecordForm from './HandlingRecordForm';
import DeleteConfirmationDialog from './DeleteConfirmationDialog';
import HandlingRecordDetailsDialog from './HandlingRecordDetailsDialog';
import { handlingRecordsService } from '../services/handlingRecordsService';
import type { HandlingSession } from '../../firestore-schema';

const HandlingRecordsManagement: React.FC = () => {
  const [formOpen, setFormOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<HandlingSession | null>(null);
  const [selectedSession, setSelectedSession] = useState<HandlingSession | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error';
  }>({
    open: false,
    message: '',
    severity: 'success'
  });

  const handleOpenAddForm = () => {
    setEditingSession(null);
    setFormOpen(true);
  };

  const handleEdit = (session: HandlingSession) => {
    setEditingSession(session);
    setFormOpen(true);
  };

  const handleView = (session: HandlingSession) => {
    setSelectedSession(session);
    setDetailsDialogOpen(true);
  };

  const handleDelete = (session: HandlingSession) => {
    setSelectedSession(session);
    setDeleteError(null);
    setDeleteDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!selectedSession) return;

    setDeleteLoading(true);
    setDeleteError(null);

    try {
      await handlingRecordsService.deleteSession(selectedSession.id);
      setDeleteDialogOpen(false);
      setSelectedSession(null);
      setRefreshTrigger(prev => prev + 1);
      setSnackbar({
        open: true,
        message: 'Handling record deleted successfully',
        severity: 'success'
      });
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : 'Failed to delete record');
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleFormSuccess = () => {
    setRefreshTrigger(prev => prev + 1);
    setSnackbar({
      open: true,
      message: editingSession 
        ? 'Handling record updated successfully' 
        : 'Handling record created successfully',
      severity: 'success'
    });
  };

  const handleCloseSnackbar = () => {
    setSnackbar(prev => ({ ...prev, open: false }));
  };

  return (
    <Box p={3}>
      <Paper sx={{ p: 3 }}>
        <Stack 
          direction="row" 
          justifyContent="space-between" 
          alignItems="center" 
          mb={3}
        >
          <Box>
            <Typography variant="h5" fontWeight="bold" gutterBottom>
              Handling Records Management
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Create, view, edit, and delete animal handling records
            </Typography>
          </Box>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleOpenAddForm}
            size="large"
          >
            Add New Record
          </Button>
        </Stack>

        <HandlingRecordsList
          onEdit={handleEdit}
          onDelete={handleDelete}
          onView={handleView}
          refreshTrigger={refreshTrigger}
        />
      </Paper>

      <HandlingRecordForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSuccess={handleFormSuccess}
        editingSession={editingSession}
      />

      <DeleteConfirmationDialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        onConfirm={handleConfirmDelete}
        session={selectedSession}
        loading={deleteLoading}
        error={deleteError}
      />

      <HandlingRecordDetailsDialog
        open={detailsDialogOpen}
        onClose={() => setDetailsDialogOpen(false)}
        session={selectedSession}
      />

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert 
          onClose={handleCloseSnackbar} 
          severity={snackbar.severity}
          variant="filled"
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default HandlingRecordsManagement;